import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/session";
import { isAdminEmailAllowed } from "@/lib/security";

// Route configurations
const studentProtectedPrefixes = ["/dashboard", "/tests", "/checkout", "/results", "/test"];
const adminProtectedPrefix = "/admin";
const adminLoginPath = "/admin/login";
const authPages = ["/login", "/register"];

// Called by Razorpay's servers, which send no browser Origin; protected by its signature instead.
const crossSiteAllowedApi = ["/api/payment/webhook"];
const unsafeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Cross-site request forgery guard: a browser always sends Origin on these
 * requests, so one from another site is refused before it reaches any route.
 */
function isCrossSiteWrite(request: NextRequest): boolean {
  if (!unsafeMethods.has(request.method)) return false;
  const { pathname } = request.nextUrl;
  if (crossSiteAllowedApi.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return false;
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") return true;
  if (!origin) return false;
  try {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? request.nextUrl.host;
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    if (isCrossSiteWrite(request)) {
      return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
    }
    return NextResponse.next();
  }

  // Retrieve session token from cookies
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const verified = token ? await verifySessionToken(token) : null;
  // An ADMIN token for an address outside the owner allowlist counts as a student.
  const session =
    verified && verified.role === "ADMIN" && !isAdminEmailAllowed(verified.email)
      ? { ...verified, role: "STUDENT" as const }
      : verified;

  const isStudentRoute = studentProtectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const isAdminRoute = pathname === adminProtectedPrefix || pathname.startsWith(`${adminProtectedPrefix}/`);
  const isAdminLogin = pathname === adminLoginPath;
  const isAuthPage = authPages.includes(pathname);

  // 1. Admin route protection
  if (isAdminRoute) {
    if (isAdminLogin) {
      // If already logged in as admin, redirect to admin portal
      if (session && session.role === "ADMIN") {
        return NextResponse.redirect(new URL("/admin", request.url));
      }
      return NextResponse.next();
    }

    // Require authentication
    if (!session) {
      const loginUrl = new URL(adminLoginPath, request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Require ADMIN role - Students attempting to access admin are redirected to student dashboard
    if (session.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return NextResponse.next();
  }

  // 2. Student route protection
  if (isStudentRoute) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // 3. Prevent authenticated users from visiting /login or /register
  if (isAuthPage && session) {
    if (session.role === "ADMIN") {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - Next.js internal files (_next/static, _next/image)
     * - Public assets and images (favicon.ico, png, svg, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

export default proxy;
