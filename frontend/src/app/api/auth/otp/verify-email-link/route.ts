import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { emailFromSupabaseLink } from "@/lib/auth/email";
import { rateLimitOr429 } from "@/lib/rateLimit/guard";
import { RATE_LIMITS } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/request";
import logger from "@/lib/logger";

/**
 * POST /api/auth/otp/verify-email-link
 * Completes verification from the link in a Supabase confirmation email.
 * The address is taken from what Supabase confirms, never from the request.
 */
export async function POST(req: NextRequest) {
  try {
    const limited = await rateLimitOr429(getClientIp(req), RATE_LIMITS.verifyOtp);
    if (limited) return limited;

    const body = await req.json().catch(() => ({}));
    const email = await emailFromSupabaseLink({
      accessToken: typeof body.accessToken === "string" ? body.accessToken : undefined,
      tokenHash: typeof body.tokenHash === "string" ? body.tokenHash : undefined,
      type: typeof body.type === "string" ? body.type : undefined,
    });
    if (!email) {
      return NextResponse.json(
        { error: "This verification link is invalid or has expired. Please request a new one from Account settings." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) {
      return NextResponse.json({ error: "No account uses this email address." }, { status: 404 });
    }
    await prisma.user.update({ where: { id: user.id }, data: { isEmailVerified: true } });
    logger.info({ userId: user.id }, "User email verified via link");

    return NextResponse.json({ success: true, email });
  } catch (error: unknown) {
    logger.error({ error: error instanceof Error ? error.message : String(error) }, "Error verifying email link");
    return NextResponse.json({ error: "Verification failed. Please try again." }, { status: 500 });
  }
}
