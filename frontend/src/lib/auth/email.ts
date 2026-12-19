/**
 * Email one-time codes (verification + password reset).
 *
 * Delivery provider, in order of preference:
 *  1. Resend (EMAIL_API_KEY + EMAIL_FROM set) — codes are generated, hashed and
 *     stored by this app, so the app stays the single source of truth for users.
 *  2. Supabase Auth email OTP (legacy fallback, NEXT_PUBLIC_SUPABASE_ANON_KEY set).
 *     Note: this also creates a shadow user in Supabase's auth.users table.
 *  3. Development only: the code is written to the server log.
 */
import { Resend } from "resend";
import { createAndSaveOtp, verifyOtp, type OtpPurpose } from "@/lib/auth/otp";
import { supabase } from "@/lib/supabase";
import { emailLogger } from "@/lib/logger";
import { appUrl } from "@/lib/auth/capabilities";

export type EmailCodePurpose = Extract<OtpPurpose, "email" | "reset">;

type Provider = "resend" | "supabase" | "dev-log";

function provider(): Provider {
  if (process.env.EMAIL_API_KEY && process.env.EMAIL_FROM) return "resend";
  if (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return "supabase";
  return "dev-log";
}

function emailHtml(code: string, purpose: EmailCodePurpose): string {
  const heading = purpose === "reset" ? "Reset your password" : "Verify your email address";
  const intro =
    purpose === "reset"
      ? "Use this code to set a new password for your Panther Law Prep account."
      : "Use this code to verify your email address on Panther Law Prep.";
  return `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 0"><tr><td align="center">
<table width="460" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;border:1px solid #e2e8f0">
<tr><td style="background:#0f2744;color:#ffffff;padding:18px 28px;font-size:16px;font-weight:bold;border-radius:8px 8px 0 0">Panther Law Prep</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 8px;font-size:20px;color:#0f172a">${heading}</h1>
<p style="margin:0 0 20px;color:#475569;font-size:14px;line-height:20px">${intro}</p>
<div style="font-size:32px;letter-spacing:10px;font-weight:bold;color:#0f172a;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:6px;padding:14px;text-align:center">${code}</div>
<p style="margin:20px 0 0;color:#64748b;font-size:12px;line-height:18px">The code expires in 10 minutes. If you didn't request it, you can ignore this email.</p>
</td></tr></table></td></tr></table></body></html>`;
}

export async function sendEmailCode(
  email: string,
  purpose: EmailCodePurpose
): Promise<{ success: boolean; error?: string; cooldownRemaining?: number; devOtp?: string }> {
  const p = provider();

  if (p === "supabase") {
    // Supabase's default templates send a confirmation *link*; templates edited to
    // include {{ .Token }} send a code. Both are handled: the link lands on
    // /verify-email/callback, the code goes through verifyEmailCode below.
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true, emailRedirectTo: `${appUrl()}/verify-email/callback` },
    });
    if (error) {
      emailLogger.error({ error: error.message, status: error.status }, "Supabase OTP send failed");
      const wait = /after (\d+) seconds/i.exec(error.message);
      if (wait) {
        return { success: false, error: `Please wait ${wait[1]} seconds before requesting another email.`, cooldownRemaining: Number(wait[1]) };
      }
      if (error.status === 429 || /rate limit/i.test(error.message)) {
        return { success: false, error: "Too many emails have been sent in the last hour. Please try again later." };
      }
      return { success: false, error: "We couldn't send the email right now. Please try again shortly." };
    }
    return { success: true };
  }

  // Refuse before creating a code, so a misconfiguration doesn't start a resend cooldown.
  if (p === "dev-log" && process.env.APP_ENVIRONMENT !== "development") {
    emailLogger.error("No email provider configured (set EMAIL_API_KEY and EMAIL_FROM)");
    return { success: false, error: "Email delivery is not configured. Please contact support." };
  }

  const otp = await createAndSaveOtp(email, purpose);
  if (!otp.success || !otp.otp) {
    return { success: false, error: otp.error, cooldownRemaining: otp.cooldownRemaining };
  }

  if (p === "dev-log") {
    emailLogger.info({ email, purpose, devOtp: otp.otp }, "[DEV ONLY] Email code issued (no email provider configured)");
    return { success: true, devOtp: otp.otp };
  }

  const resend = new Resend(process.env.EMAIL_API_KEY);
  const fromName = process.env.EMAIL_FROM_NAME || "Panther Law Prep";
  const { error } = await resend.emails.send({
    from: `${fromName} <${process.env.EMAIL_FROM}>`,
    to: email,
    subject:
      purpose === "reset"
        ? `${otp.otp} is your Panther Law Prep password reset code`
        : `${otp.otp} is your Panther Law Prep verification code`,
    html: emailHtml(otp.otp, purpose),
    text: `Your Panther Law Prep code is ${otp.otp}. It expires in 10 minutes.`,
  });
  if (error) {
    emailLogger.error({ error: error.message }, "Resend email send failed");
    return { success: false, error: "We couldn't send the email. Please try again shortly." };
  }
  return { success: true };
}

export async function verifyEmailCode(
  email: string,
  purpose: EmailCodePurpose,
  code: string
): Promise<{ success: boolean; error?: string }> {
  if (provider() !== "supabase") {
    return verifyOtp(email, purpose, code);
  }

  // Legacy Supabase path. Wrong-code attempts are still capped by our own counter.
  const gate = await verifyOtp(email, purpose, code, { externalCheck: async () => {
    const first = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    if (!first.error) return true;
    const second = await supabase.auth.verifyOtp({ email, token: code, type: "signup" });
    return !second.error;
  } });
  return gate;
}

/**
 * Resolve the email address proven by a Supabase confirmation link.
 * Accepts either the implicit-flow access token (default templates) or a
 * token_hash (templates using {{ .TokenHash }}).
 */
export async function emailFromSupabaseLink(input: {
  accessToken?: string;
  tokenHash?: string;
  type?: string;
}): Promise<string | null> {
  if (provider() !== "supabase") return null;
  if (input.tokenHash) {
    const allowed = ["email", "magiclink", "signup", "invite", "email_change"] as const;
    const type = (allowed as readonly string[]).includes(input.type ?? "") ? (input.type as (typeof allowed)[number]) : "email";
    const { data, error } = await supabase.auth.verifyOtp({ token_hash: input.tokenHash, type });
    if (error || !data.user?.email) return null;
    return data.user.email.toLowerCase();
  }
  if (input.accessToken) {
    const { data, error } = await supabase.auth.getUser(input.accessToken);
    if (error || !data.user?.email || !data.user.email_confirmed_at) return null;
    return data.user.email.toLowerCase();
  }
  return null;
}
