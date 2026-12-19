/**
 * Which sign-in and messaging channels are actually configured on this deployment.
 * Only booleans/modes are exposed: never the values of the variables.
 */
export type EmailMode = "code" | "supabase" | "dev" | "off";

export function emailMode(): EmailMode {
  if (process.env.EMAIL_API_KEY && process.env.EMAIL_FROM) return "code";
  if (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return "supabase";
  if (process.env.APP_ENVIRONMENT === "development") return "dev";
  return "off";
}

export function smsConfigured(): boolean {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  return Boolean(sid && sid.startsWith("AC") && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER);
}

export function smsAvailable(): boolean {
  return smsConfigured() || process.env.APP_ENVIRONMENT === "development";
}

export function appUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
}

export function capabilities() {
  return {
    email: emailMode(),
    sms: smsAvailable(),
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    microsoft: Boolean(
      (process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_SECRET) ||
        (process.env.AZURE_AD_CLIENT_ID && process.env.AZURE_AD_CLIENT_SECRET)
    ),
  };
}
