import { NextResponse } from "next/server";
import { hash } from "@node-rs/argon2";
import prisma from "@/lib/db/client";
import { RegisterSchema } from "@/lib/validation/auth";
import { signSessionToken, setSessionCookie } from "@/lib/session";
import logger from "@/lib/logger";
import { rateLimitOr429 } from "@/lib/rateLimit/guard";
import { RATE_LIMITS } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/request";
import { sendEmailCode, verifyEmailCode } from "@/lib/auth/email";
import { isDevMode } from "@/lib/security";

/**
 * POST /api/auth/register
 *
 * Sign-up takes two steps, and no account exists until the email is proven:
 *  1. { name, email, phone?, password, confirmPassword }
 *     Checks the details and emails a 6-digit code. Nothing is saved.
 *  2. The same body plus { code }
 *     Checks the code, then creates the account (email already verified)
 *     and signs the student in.
 *
 * An older account at the same address that was never verified is taken over
 * by whoever proves they own the inbox, as a password reset would allow.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const code = typeof body.code === "string" ? body.code.trim() : "";

    // Step 1 sends an email, so it gets the strict sign-up limit; step 2 only checks a code.
    const limited = await rateLimitOr429(getClientIp(req), code ? RATE_LIMITS.verifyOtp : RATE_LIMITS.register);
    if (limited) return limited;

    const result = RegisterSchema.safeParse(body);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const path = issue.path[0]?.toString() || "form";
        if (!fieldErrors[path]) fieldErrors[path] = issue.message;
      }
      return NextResponse.json({ error: "Validation failed", fieldErrors }, { status: 400 });
    }

    const { name, email, phone, password } = result.data;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, isEmailVerified: true, role: true },
    });
    if (existing && (existing.isEmailVerified || existing.role !== "STUDENT")) {
      return NextResponse.json(
        { error: "An account with this email address already exists. Please sign in." },
        { status: 409 }
      );
    }

    // Step 1: email the code.
    if (!code) {
      const sent = await sendEmailCode(normalizedEmail, "email");
      if (!sent.success) {
        return NextResponse.json(
          { error: sent.error || "We couldn't send the verification email. Please try again.", cooldownRemaining: sent.cooldownRemaining },
          { status: sent.cooldownRemaining ? 429 : 503 }
        );
      }
      return NextResponse.json({
        verificationRequired: true,
        email: normalizedEmail,
        message: "We've emailed you a 6-digit code.",
        ...(isDevMode() && sent.devOtp ? { devOtp: sent.devOtp } : {}),
      });
    }

    // Step 2: check the code, then create the account.
    const verified = await verifyEmailCode(normalizedEmail, "email", code);
    if (!verified.success) {
      return NextResponse.json({ error: verified.error || "That code is not correct." }, { status: 400 });
    }

    const passwordHash = await hash(password, {
      memoryCost: 19456,
      timeCost: 2,
      outputLen: 32,
      parallelism: 1,
    });

    const data = {
      name,
      // Stored in E.164 so it matches numbers verified later via SMS.
      phone: phone ? `+91${phone}` : null,
      passwordHash,
      isEmailVerified: true,
      isActive: true,
    };
    const select = { id: true, name: true, email: true, role: true, createdAt: true } as const;

    const user = existing
      ? await prisma.user.update({ where: { id: existing.id }, data, select })
      : await prisma.user.create({
          // Role is always STUDENT here; admins are only created from the command line.
          data: { ...data, email: normalizedEmail, role: "STUDENT" },
          select,
        });

    const token = await signSessionToken({ id: user.id, email: user.email, name: user.name, role: user.role });
    await setSessionCookie(token);

    logger.info({ userId: user.id, claimedUnverified: Boolean(existing) }, "User registered with a verified email");

    return NextResponse.json({ success: true, user, message: "Registration successful" }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Registration failed";
    logger.error({ error: message }, "Registration error");
    return NextResponse.json({ error: "Failed to create account. Please try again." }, { status: 500 });
  }
}
