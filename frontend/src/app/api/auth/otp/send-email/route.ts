import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/session";
import { sendEmailCode } from "@/lib/auth/email";
import { rateLimitOr429 } from "@/lib/rateLimit/guard";
import { RATE_LIMITS } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/request";
import logger from "@/lib/logger";
import { isDevMode } from "@/lib/security";

/**
 * POST /api/auth/otp/send-email
 * Sends a 6-digit email verification code to the signed-in user's email
 * (or to `email` in the body, e.g. straight after registration).
 */
export async function POST(req: NextRequest) {
  try {
    const limited = await rateLimitOr429(getClientIp(req), RATE_LIMITS.sendOtp);
    if (limited) return limited;

    const body = await req.json().catch(() => ({}));
    let email = body.email ? String(body.email).toLowerCase().trim() : "";
    if (!email) {
      const session = await getCurrentSession();
      if (session) email = session.email;
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "A valid email address is required." }, { status: 400 });
    }

    const result = await sendEmailCode(email, "email");
    if (!result.success) {
      return NextResponse.json(
        { error: result.error, cooldownRemaining: result.cooldownRemaining },
        { status: result.cooldownRemaining ? 429 : 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Verification email sent.",
      ...(isDevMode() && result.devOtp ? { devOtp: result.devOtp } : {}),
    });
  } catch (error: unknown) {
    logger.error({ error: error instanceof Error ? error.message : String(error) }, "Error sending email OTP");
    return NextResponse.json({ error: "Failed to send verification code. Please try again." }, { status: 500 });
  }
}
