import { NextResponse } from "next/server";
import { requireAdmin, handleAuthError } from "@/lib/auth-server";
import { prisma } from "@/lib/db/client";
import { SUBSCRIPTION_DURATION_DAYS, SUBSCRIPTION_PRICE_PAISE } from "@/lib/constants";

const set = (...names: string[]) => names.every((n) => Boolean(process.env[n]?.trim()));

/**
 * GET /api/admin/settings — which integrations are configured on this server.
 * Reports only whether each variable is present, never its value.
 */
export async function GET() {
  try {
    await requireAdmin();

    let databaseOk = false;
    try {
      await prisma.$queryRaw`SELECT 1`;
      databaseOk = true;
    } catch {
      databaseOk = false;
    }

    const keyId = process.env.RAZORPAY_KEY_ID ?? "";
    return NextResponse.json({
      environment: process.env.APP_ENVIRONMENT || process.env.NODE_ENV || "unknown",
      appUrl: process.env.NEXT_PUBLIC_APP_URL || null,
      plan: { pricePaise: SUBSCRIPTION_PRICE_PAISE, durationDays: SUBSCRIPTION_DURATION_DAYS },
      integrations: [
        {
          id: "database",
          group: "Core",
          name: "Database (PostgreSQL)",
          ok: databaseOk,
          detail: databaseOk ? "Connected" : "Can't reach the database — check DATABASE_URL",
          vars: ["DATABASE_URL", "DIRECT_URL"],
        },
        {
          id: "auth",
          group: "Core",
          name: "Session signing secret",
          ok: (process.env.AUTH_SECRET?.length ?? 0) >= 32,
          detail: "AUTH_SECRET must be at least 32 random characters",
          vars: ["AUTH_SECRET"],
        },
        {
          id: "adminallow",
          group: "Core",
          name: "Admin owner allowlist",
          ok: set("ADMIN_EMAILS"),
          detail: set("ADMIN_EMAILS")
            ? "Only the listed owner emails can open the admin panel"
            : "Not set: any account marked admin in the database can open the admin panel",
          vars: ["ADMIN_EMAILS"],
        },
        {
          id: "appurl",
          group: "Core",
          name: "Public site URL",
          ok: set("NEXT_PUBLIC_APP_URL"),
          detail: "Used for sign-in redirects and payment callbacks",
          vars: ["NEXT_PUBLIC_APP_URL"],
        },
        {
          id: "razorpay",
          group: "Payments",
          name: "Razorpay API keys",
          ok: set("RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET"),
          detail: keyId ? (keyId.startsWith("rzp_live_") ? "Live mode" : "Test mode") : "Not configured — students can't pay yet",
          vars: ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "NEXT_PUBLIC_RAZORPAY_KEY_ID"],
        },
        {
          id: "webhook",
          group: "Payments",
          name: "Razorpay webhook",
          ok: set("RAZORPAY_WEBHOOK_SECRET"),
          detail: "Activates access even if the student closes the tab after paying",
          vars: ["RAZORPAY_WEBHOOK_SECRET"],
        },
        {
          id: "google",
          group: "Sign-in",
          name: "Google sign-in",
          ok: set("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"),
          detail: "OAuth client from Google Cloud Console",
          vars: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
        },
        {
          id: "microsoft",
          group: "Sign-in",
          name: "Microsoft sign-in",
          ok: set("MICROSOFT_CLIENT_ID", "MICROSOFT_CLIENT_SECRET") || set("AZURE_AD_CLIENT_ID", "AZURE_AD_CLIENT_SECRET"),
          detail: "App registration in Microsoft Entra ID",
          vars: ["MICROSOFT_CLIENT_ID", "MICROSOFT_CLIENT_SECRET"],
        },
        {
          id: "email",
          group: "Messaging",
          name: "Email codes",
          ok: set("EMAIL_API_KEY", "EMAIL_FROM") || set("NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"),
          detail: set("EMAIL_API_KEY", "EMAIL_FROM") ? "Resend" : set("NEXT_PUBLIC_SUPABASE_URL") ? "Supabase Auth email" : "Not configured",
          vars: ["EMAIL_API_KEY", "EMAIL_FROM"],
        },
        {
          id: "sms",
          group: "Messaging",
          name: "SMS codes (phone sign-in)",
          ok: set("TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_PHONE_NUMBER"),
          detail: "Twilio account for phone verification",
          vars: ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_PHONE_NUMBER"],
        },
        {
          id: "ratelimit",
          group: "Security",
          name: "Shared rate limiting",
          ok: set("UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"),
          detail: set("UPSTASH_REDIS_REST_URL") ? "Upstash Redis" : "Using per-server memory (fine for one server)",
          vars: ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"],
          optional: true,
        },
      ],
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
