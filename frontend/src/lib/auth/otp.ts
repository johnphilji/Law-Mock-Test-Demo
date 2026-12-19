import crypto from "crypto";
import { prisma } from "@/lib/db/client";

const OTP_EXPIRY_MINUTES = 10;
/** Wrong guesses allowed per code before it is burned and a new one must be requested. */
export const MAX_OTP_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 60;

/** email = email verification, reset = password reset, phone = phone verification. */
export type OtpPurpose = "email" | "reset" | "phone";

export interface OtpResult {
  success: boolean;
  message?: string;
  error?: string;
  cooldownRemaining?: number;
}

/**
 * Generates a cryptographically secure 6-digit numeric OTP.
 */
export function generateSixDigitOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

/**
 * Hashes an OTP with SHA-256 before database storage.
 */
export function hashOtp(otp: string): string {
  return crypto.createHash("sha256").update(otp.trim()).digest("hex");
}

function keyFor(identifier: string, type: OtpPurpose): string {
  return `${type}:${identifier.trim().toLowerCase()}`;
}

/**
 * Failed guesses are recorded as rows in verification_tokens under a separate
 * identifier ("fail:<key>"), so no schema change is needed. They expire with the code.
 */
function failKeyFor(tokenKey: string): string {
  return `fail:${tokenKey}`;
}

async function recordFailure(tokenKey: string): Promise<number> {
  const expires = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
  await prisma.verificationToken.create({
    data: { identifier: failKeyFor(tokenKey), token: `fail_${crypto.randomUUID()}`, expires },
  });
  return prisma.verificationToken.count({
    where: { identifier: failKeyFor(tokenKey), expires: { gt: new Date() } },
  });
}

async function clearAll(tokenKey: string): Promise<void> {
  await prisma.verificationToken.deleteMany({
    where: { identifier: { in: [tokenKey, failKeyFor(tokenKey)] } },
  });
}

/**
 * Issue and persist an OTP for the given identifier and purpose.
 * Enforces a resend cooldown and replaces any previous code (and its failure count).
 */
export async function createAndSaveOtp(
  identifier: string,
  type: OtpPurpose
): Promise<{ success: boolean; otp?: string; error?: string; cooldownRemaining?: number }> {
  const tokenKey = keyFor(identifier, type);

  const existing = await prisma.verificationToken.findFirst({
    where: { identifier: tokenKey },
    orderBy: { expires: "desc" },
  });

  if (existing) {
    const createdAt = existing.expires.getTime() - OTP_EXPIRY_MINUTES * 60 * 1000;
    const cooldownRemaining = Math.ceil((createdAt + RESEND_COOLDOWN_SECONDS * 1000 - Date.now()) / 1000);
    if (cooldownRemaining > 0) {
      return {
        success: false,
        error: `Please wait ${cooldownRemaining} seconds before requesting a new code.`,
        cooldownRemaining,
      };
    }
  }

  await clearAll(tokenKey);

  const otp = generateSixDigitOtp();
  await prisma.verificationToken.create({
    data: {
      identifier: tokenKey,
      token: hashOtp(otp),
      expires: new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000),
    },
  });

  return { success: true, otp };
}

/**
 * Verify a 6-digit OTP. Single use: consumed on success.
 * After MAX_OTP_ATTEMPTS wrong guesses the code is invalidated.
 *
 * `externalCheck` lets a delivery provider that owns the code (Supabase) decide
 * validity while this function still enforces the attempt cap.
 */
export async function verifyOtp(
  identifier: string,
  type: OtpPurpose,
  candidateOtp: string,
  options: { externalCheck?: () => Promise<boolean> } = {}
): Promise<OtpResult> {
  const tokenKey = keyFor(identifier, type);
  const now = new Date();

  const failures = await prisma.verificationToken.count({
    where: { identifier: failKeyFor(tokenKey), expires: { gt: now } },
  });
  if (failures >= MAX_OTP_ATTEMPTS) {
    await prisma.verificationToken.deleteMany({ where: { identifier: tokenKey } });
    return {
      success: false,
      error: "Too many incorrect attempts. Please request a new code.",
    };
  }

  // Our own codes are 6 digits; Supabase projects can be configured for up to 10.
  const pattern = options.externalCheck ? /^\d{6,10}$/ : /^\d{6}$/;
  if (!pattern.test(candidateOtp.trim())) {
    return { success: false, error: "Please enter the full code from your email." };
  }

  let valid = false;
  if (options.externalCheck) {
    valid = await options.externalCheck();
  } else {
    const record = await prisma.verificationToken.findFirst({
      where: { identifier: tokenKey },
    });
    if (record && record.expires < now) {
      await clearAll(tokenKey);
      return { success: false, error: "This code has expired. Please request a new code." };
    }
    if (record) {
      const a = Buffer.from(record.token);
      const b = Buffer.from(hashOtp(candidateOtp));
      valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    }
  }

  if (!valid) {
    const count = await recordFailure(tokenKey);
    const left = MAX_OTP_ATTEMPTS - count;
    return {
      success: false,
      error:
        left > 0
          ? `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} remaining.`
          : "Too many incorrect attempts. Please request a new code.",
    };
  }

  await clearAll(tokenKey);
  return { success: true, message: "Code verified successfully." };
}
