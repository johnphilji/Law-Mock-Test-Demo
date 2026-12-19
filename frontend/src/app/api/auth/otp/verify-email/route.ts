import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/session";
import { prisma } from "@/lib/db/client";
import { verifyEmailCode } from "@/lib/auth/email";
import { rateLimitOr429 } from "@/lib/rateLimit/guard";
import { RATE_LIMITS } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/request";
import logger from "@/lib/logger";

/**
 * POST /api/auth/otp/verify-email
 * Verifies the 6-digit code and marks the matching user's email as verified.
 */
export async function POST(req: NextRequest) {
  try {
    const limited = await rateLimitOr429(getClientIp(req), RATE_LIMITS.verifyOtp);
    if (limited) return limited;

    const body = await req.json().catch(() => ({}));
    let email = body.email ? String(body.email).toLowerCase().trim() : "";
    if (!email) {
      const session = await getCurrentSession();
      if (session) email = session.email;
    }
    if (!email) {
      return NextResponse.json({ error: "Email address is required." }, { status: 400 });
    }

    const result = await verifyEmailCode(email, "email", String(body.code ?? "").trim());
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      await prisma.user.update({ where: { id: user.id }, data: { isEmailVerified: true } });
      logger.info({ userId: user.id }, "User email marked as verified");
    }

    return NextResponse.json({ success: true, message: "Email verified successfully." });
  } catch (error: unknown) {
    logger.error({ error: error instanceof Error ? error.message : String(error) }, "Error verifying email OTP");
    return NextResponse.json({ error: "Verification failed. Please try again." }, { status: 500 });
  }
}
