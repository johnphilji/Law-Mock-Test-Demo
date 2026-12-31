/**
 * Central security switches. Kept dependency-free so the proxy can import it.
 */

/**
 * Developer shortcuts (free enrolment, codes shown on screen, log-only email)
 * are allowed only when APP_ENVIRONMENT is "development" AND this is not a
 * Vercel production deployment. A misconfigured variable on the live site can
 * therefore never switch them on.
 */
export function isDevMode(): boolean {
  if (process.env.VERCEL_ENV === "production") return false;
  return process.env.APP_ENVIRONMENT === "development";
}

/**
 * Optional owner allowlist for the admin panel. When ADMIN_EMAILS is set
 * (comma-separated), only those addresses may use admin features, even if a
 * database row says ADMIN. When it is unset, the database role alone decides.
 */
export function isAdminEmailAllowed(email: string | null | undefined): boolean {
  const raw = process.env.ADMIN_EMAILS?.trim();
  if (!raw) return true;
  if (!email) return false;
  const allowed = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.trim().toLowerCase());
}

/** How long a signed-in session lasts. Admin sessions are kept short. */
export const STUDENT_SESSION_SECONDS = 7 * 24 * 60 * 60;
export const ADMIN_SESSION_SECONDS = 12 * 60 * 60;
