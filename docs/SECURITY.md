# Security

How Educhase protects accounts, the admin panel, payments and data.

## Admin panel
- Only accounts with the ADMIN role can open `/admin` or call `/api/admin/*`. Every admin endpoint re-checks the role in the database on each request, so an old session can't keep admin access after its role is removed.
- **Owner allowlist:** set `ADMIN_EMAILS` (comma-separated) in the hosting environment. When it's set, only those addresses get admin access, even if a database row says ADMIN.
- Admin rights can't be granted from the website. The only way to create an admin is the command-line script `npm run db:bootstrap-admin`.
- Admin sessions expire after 12 hours; student sessions after 7 days.
- Admin pages are sent with `noindex` and `no-store`.

## Sign-in
- Passwords are hashed with argon2. Session cookies are HTTP-only, `Secure` in production and `SameSite=Lax`, and hold a signed token (HS256, `AUTH_SECRET` of at least 32 characters).
- Login is rate-limited per IP and email, and also per account from any IP. This stops password guessing spread across many addresses.
- Google sign-in requires a verified Google email. Microsoft sign-in never links to an existing account by email.

## Requests
- Cross-site POST/PUT/PATCH/DELETE requests to `/api/*` are refused, based on the `Origin` and `Sec-Fetch-Site` headers. The only exception is the Razorpay webhook, which is checked by its signature instead.
- Headers on every page: HSTS (2 years, preload), CSP, `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy, COOP and a permissions policy.

## Payments (Razorpay)
- The price is set on the server and never read from the browser.
- Payment signatures are checked in constant time. The payment is confirmed again with Razorpay's API, and the amount and currency must match the stored order.
- Webhooks are signature-checked and processed once only (idempotent).
- Only the public key ID is sent to the browser; the key secret and webhook secret stay on the server.

## What the browser can see
- No server secrets are in the browser code. Variables reach the browser only when their names start with `NEXT_PUBLIC_`, and only two values are public by design: the site URL and the Razorpay key ID.
- During an exam the browser gets questions and options only: no correct answers and no explanations. Answers are scored on the server.
- Production builds don't publish source maps. Server errors are returned as plain messages without internal details.

## Developer shortcuts
Free enrolment, codes shown on screen and log-only email work only when `APP_ENVIRONMENT=development` **and** the deployment isn't Vercel production. A wrong variable on the live site can't turn them on.

## Database (Supabase)
The app reaches the database only from the server. To make sure Supabase's public Data API can't read or change the tables, run `backend/prisma/sql/lock-supabase-data-api.sql` once in the Supabase SQL editor. It turns on row-level security and removes the API roles' access. It's safe to run again after new tables are added.
