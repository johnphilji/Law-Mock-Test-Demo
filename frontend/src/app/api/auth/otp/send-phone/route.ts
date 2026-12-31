import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/session";
import { prisma } from "@/lib/db/client";
import { normalizePhoneNumber } from "@/lib/auth/phone";
import { createAndSaveOtp } from "@/lib/auth/otp";
import { smsAvailable } from "@/lib/auth/capabilities";
import logger from "@/lib/logger";
import { rateLimitOr429 } from "@/lib/rateLimit/guard";
import { RATE_LIMITS } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/request";
import { isDevMode } from "@/lib/security";

/**
 * POST /api/auth/otp/send-phone
 * Validates phone, checks cooldown, generates 6-digit OTP and delivers via SMS or dev logger.
 */
export async function POST(req: NextRequest) {
  try {
    const limited = await rateLimitOr429(getClientIp(req), RATE_LIMITS.sendOtp);
    if (limited) return limited;

    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required to add and verify a phone number." }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const rawPhone = body.phone ? String(body.phone) : "";

    const { valid, normalized, error: phoneError } = normalizePhoneNumber(rawPhone);
    if (!valid || !normalized) {
      return NextResponse.json({ error: phoneError || "Invalid phone number." }, { status: 400 });
    }

    if (!smsAvailable()) {
      return NextResponse.json(
        { error: "Mobile verification isn't available yet. Please use your email address instead." },
        { status: 503 }
      );
    }

    // Check if phone number is already verified by another account
    const existing = await prisma.user.findFirst({
      where: {
        phone: normalized,
        isPhoneVerified: true,
        id: { not: session.id },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "This mobile number is already registered and verified with another account." },
        { status: 409 }
      );
    }

    const otpResult = await createAndSaveOtp(normalized, "phone");
    if (!otpResult.success) {
      return NextResponse.json(
        { error: otpResult.error, cooldownRemaining: otpResult.cooldownRemaining },
        { status: 429 }
      );
    }

    // Update candidate's phone in unverified state until code confirmed
    await prisma.user.update({
      where: { id: session.id },
      data: { phone: normalized, isPhoneVerified: false },
    });

    // Check for Twilio / SMS provider credentials
    const twilioSid = process.env.TWILIO_ACCOUNT_SID;
    const twilioToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioFrom = process.env.TWILIO_PHONE_NUMBER;

    if (twilioSid && twilioToken && twilioFrom && twilioSid.startsWith("AC")) {
      try {
        const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString("base64");
        const formParams = new URLSearchParams({
          To: normalized,
          From: twilioFrom,
          Body: `Your Educhase phone verification code is: ${otpResult.otp}. Valid for 10 minutes.`,
        });

        const smsRes = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
          method: "POST",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: formParams.toString(),
        });
        if (!smsRes.ok) {
          logger.error({ status: smsRes.status }, "SMS gateway rejected the message");
          return NextResponse.json({ error: "We couldn't send the SMS. Please check the number and try again." }, { status: 502 });
        }
      } catch (smsErr: unknown) {
        logger.error({ error: (smsErr instanceof Error ? smsErr.message : String(smsErr)) }, "SMS gateway dispatch error");
        return NextResponse.json({ error: "We couldn't send the SMS. Please try again shortly." }, { status: 502 });
      }
    } else {
      logger.info({ phone: normalized, devOtp: otpResult.otp }, "[DEV ONLY] Phone OTP issued (Twilio credentials not configured)");
    }

    return NextResponse.json({
      success: true,
      phone: normalized,
      message: `Verification code sent to ${normalized}.`,
      ...(isDevMode() ? { devOtp: otpResult.otp } : {}),
    });
  } catch (error: unknown) {
    logger.error({ error: error instanceof Error ? error.message : String(error) }, "Error sending phone OTP");
    return NextResponse.json({ error: "Failed to send SMS code. Please try again." }, { status: 500 });
  }
}
