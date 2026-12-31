import { NextResponse } from "next/server";
import { verify } from "@node-rs/argon2";
import prisma from "@/lib/db/client";
import { LoginSchema } from "@/lib/validation/auth";
import { normalizePhoneNumber } from "@/lib/auth/phone";
import { rateLimitOr429 } from "@/lib/rateLimit/guard";
import { RATE_LIMITS } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/request";
import { signSessionToken, setSessionCookie } from "@/lib/session";
import logger from "@/lib/logger";
import { sendEmailCode, verifyEmailCode } from "@/lib/auth/email";
import { isDevMode } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const identifier = String(body.email ?? body.identifier ?? "").trim();

    const limited = await rateLimitOr429(`${getClientIp(req)}:${identifier.toLowerCase()}`, RATE_LIMITS.login);
    if (limited) return limited;
    if (identifier) {
      const accountLimited = await rateLimitOr429(`account:${identifier.toLowerCase()}`, RATE_LIMITS.loginAccount);
      if (accountLimited) return accountLimited;
    }

    // 1. Accept either an email address or a VERIFIED mobile number.
    const isEmail = identifier.includes("@");
    const phone = isEmail ? null : normalizePhoneNumber(identifier);
    const password = String(body.password ?? "");

    if (isEmail) {
      const result = LoginSchema.safeParse({ email: identifier, password });
      if (!result.success) {
        return NextResponse.json({ error: "Invalid email or password format." }, { status: 400 });
      }
    } else if (!phone?.valid || !password) {
      return NextResponse.json(
        { error: "Enter a valid email address or 10-digit mobile number." },
        { status: 400 }
      );
    }

    const badCredentials = isEmail
      ? "Invalid email or password."
      : "Invalid mobile number or password. Mobile sign-in works only after your number is verified in Account Settings.";

    // 2. Fetch user from database
    const select = {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        role: true,
        isActive: true,
        isEmailVerified: true,
      } as const;
    const user = isEmail
      ? await prisma.user.findUnique({ where: { email: identifier.toLowerCase() }, select })
      : await prisma.user.findFirst({ where: { phone: phone!.normalized, isPhoneVerified: true }, select });

    if (!user) {
      // Delay response slightly to prevent timing attacks
      await new Promise((r) => setTimeout(r, 200));
      return NextResponse.json(
        { error: badCredentials },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "Your account has been deactivated. Please contact support." },
        { status: 403 }
      );
    }

    // 3. Check if account is password-less (e.g. created via Google / Microsoft OAuth)
    if (!user.passwordHash) {
      return NextResponse.json(
        {
          error:
            "This account was created via social login. Please sign in using Google or Microsoft.",
        },
        { status: 400 }
      );
    }

    // 4. Verify Argon2 password hash
    const isValid = await verify(user.passwordHash, password);
    if (!isValid) {
      return NextResponse.json(
        { error: badCredentials },
        { status: 401 }
      );
    }

    // 4. Update last login timestamp asynchronously
    // A student whose email was never verified must enter a code before signing in.
    // The password was right, so the code goes to the address on the account.
    if (user.role === "STUDENT" && !user.isEmailVerified) {
      const code = typeof body.code === "string" ? body.code.trim() : "";
      if (!code) {
        const sent = await sendEmailCode(user.email, "email");
        if (!sent.success && !sent.cooldownRemaining) {
          return NextResponse.json(
            { error: sent.error || "We couldn't send the verification email. Please try again shortly." },
            { status: 503 }
          );
        }
        return NextResponse.json(
          {
            error: "Verify your email to continue. We've sent a 6-digit code to your inbox.",
            code: "EMAIL_VERIFICATION_REQUIRED",
            email: user.email,
            ...(sent.cooldownRemaining ? { cooldownRemaining: sent.cooldownRemaining } : {}),
            ...(isDevMode() && sent.devOtp ? { devOtp: sent.devOtp } : {}),
          },
          { status: 403 }
        );
      }
      const verified = await verifyEmailCode(user.email, "email", code);
      if (!verified.success) {
        return NextResponse.json(
          { error: verified.error || "That code is not correct.", code: "EMAIL_VERIFICATION_REQUIRED", email: user.email },
          { status: 400 }
        );
      }
      await prisma.user.update({ where: { id: user.id }, data: { isEmailVerified: true } });
      logger.info({ userId: user.id }, "Email verified at sign-in");
    }

    prisma.user
      .update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      })
      .catch((e) => logger.warn({ error: e.message }, "Failed to update lastLoginAt"));

    // 5. Create secure session cookie
    const token = await signSessionToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
    await setSessionCookie(token);

    logger.info({ userId: user.id, role: user.role }, "User logged in successfully");

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      message: "Login successful",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Login failed";
    logger.error({ error: message }, "Login error");
    return NextResponse.json(
      { error: "An unexpected error occurred during login. Please try again." },
      { status: 500 }
    );
  }
}
