import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { sendEmailCode } from "@/lib/auth/email";
import { rateLimitOr429 } from "@/lib/rateLimit/guard";
import { RATE_LIMITS } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/request";
import { authLogger } from "@/lib/logger";

/**
 * POST /api/auth/forgot-password  { email }
 * Emails a 6-digit reset code. Always answers the same way whether or not the
 * account exists, so the endpoint can't be used to discover registered emails.
 */
export async function POST(req: NextRequest) {
  const limited = await rateLimitOr429(getClientIp(req), RATE_LIMITS.forgotPassword);
  if (limited) return limited;

  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").toLowerCase().trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const generic = NextResponse.json({
    success: true,
    message: "If an account exists for this email, a reset code has been sent.",
  });

  try {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, isActive: true } });
    if (!user || !user.isActive) return generic;

    const result = await sendEmailCode(email, "reset");
    if (!result.success && result.cooldownRemaining) {
      return NextResponse.json(
        { error: result.error, cooldownRemaining: result.cooldownRemaining },
        { status: 429 }
      );
    }
    if (!result.success) {
      authLogger.error({ userId: user.id, error: result.error }, "Failed to send password reset code");
    }
  } catch (err: unknown) {
    authLogger.error({ error: err instanceof Error ? err.message : String(err) }, "Forgot password error");
  }
  return generic;
}
