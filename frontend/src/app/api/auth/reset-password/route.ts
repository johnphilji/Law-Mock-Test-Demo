import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { hash } from "@node-rs/argon2";
import prisma from "@/lib/db/client";
import { PASSWORD_MIN_LENGTH } from "@/lib/constants";
import { verifyEmailCode } from "@/lib/auth/email";
import { rateLimitOr429 } from "@/lib/rateLimit/guard";
import { RATE_LIMITS } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/request";
import { authLogger } from "@/lib/logger";

const ARGON2_OPTIONS = { memoryCost: 19456, timeCost: 2, outputLen: 32, parallelism: 1 };

/**
 * POST /api/auth/reset-password
 * Two ways to prove ownership:
 *  - { email, code, password }  — 6-digit code from /api/auth/forgot-password
 *  - { token, password }        — legacy link token (PasswordResetToken table)
 */
export async function POST(req: NextRequest) {
  try {
    const limited = await rateLimitOr429(getClientIp(req), RATE_LIMITS.resetPassword);
    if (limited) return limited;

    const body = await req.json().catch(() => ({}));
    const password = String(body.password ?? "");

    if (password.length < PASSWORD_MIN_LENGTH) {
      return NextResponse.json(
        { error: `Password must be at least ${PASSWORD_MIN_LENGTH} characters.` },
        { status: 400 }
      );
    }

    // --- Code-based reset ---
    if (body.code) {
      const email = String(body.email ?? "").toLowerCase().trim();
      const user = await prisma.user.findUnique({ where: { email }, select: { id: true, isActive: true } });
      const check = await verifyEmailCode(email, "reset", String(body.code).trim());
      if (!check.success || !user || !user.isActive) {
        return NextResponse.json(
          { error: check.error || "Invalid or expired code. Please request a new one." },
          { status: 400 }
        );
      }
      // Receiving the code proves the user controls this inbox, so the email counts as verified.
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await hash(password, ARGON2_OPTIONS), isEmailVerified: true },
      });
      authLogger.info({ userId: user.id }, "Password reset via email code");
      return NextResponse.json({ success: true, message: "Password updated. You can now sign in." });
    }

    // --- Legacy link-token reset ---
    const token = String(body.token ?? "");
    if (!token) {
      return NextResponse.json({ error: "A reset code is required." }, { status: 400 });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const resetRecord = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });

    if (!resetRecord || resetRecord.used || resetRecord.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "Invalid or expired password reset link. Please request a new one." },
        { status: 400 }
      );
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetRecord.userId },
        data: { passwordHash: await hash(password, ARGON2_OPTIONS) },
      }),
      prisma.passwordResetToken.update({ where: { id: resetRecord.id }, data: { used: true } }),
    ]);

    return NextResponse.json({ success: true, message: "Password updated. You can now sign in." });
  } catch (err: unknown) {
    authLogger.error({ error: err instanceof Error ? err.message : String(err) }, "Password reset error");
    return NextResponse.json(
      { error: "An unexpected error occurred while resetting your password." },
      { status: 500 }
    );
  }
}
