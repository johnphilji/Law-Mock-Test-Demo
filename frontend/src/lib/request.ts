/**
 * Best-effort client IP for rate limiting. On Vercel the first entry of
 * x-forwarded-for is the real client address.
 */
export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return (fwd.split(",")[0] ?? "").trim() || "unknown";
  return req.headers.get("x-real-ip") ?? "unknown";
}
