import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession, signSessionToken, setSessionCookie, clearSessionCookie } from "@/lib/session";
import prisma from "@/lib/db/client";
import { cleanName, isPlaceholderName, isValidName } from "@/lib/names";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  // Fetch verified user details from database
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      isEmailVerified: true,
      isPhoneVerified: true,
      passwordHash: true,
      createdAt: true,
      lastLoginAt: true,
      accounts: {
        select: {
          id: true,
          provider: true,
        },
      },
    },
  });

  if (!user || !user.isActive) {
    return NextResponse.json({ user: null, error: "Account inactive" }, { status: 401 });
  }

  // Sessions from before sign-up required a verified email: sign them out so the
  // student signs in again and enters the emailed code.
  if (user.role === "STUDENT" && !user.isEmailVerified) {
    await clearSessionCookie();
    return NextResponse.json(
      { user: null, code: "EMAIL_VERIFICATION_REQUIRED", error: "Please sign in again to verify your email." },
      { status: 401 }
    );
  }

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      needsName: isPlaceholderName(user.name),
      email: user.email,
      phone: user.phone,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
      isPhoneVerified: user.isPhoneVerified,
      hasPassword: Boolean(user.passwordHash),
      linkedAccounts: (user.accounts || []).map((acc: { id: string; provider: string }) => ({
        id: acc.id,
        provider: acc.provider,
      })),
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
    },
  });
}

/**
 * PATCH /api/auth/me
 * Lets a signed-in user change their display name. The session cookie is
 * re-issued so the new name shows everywhere straight away.
 */
export async function PATCH(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? cleanName(body.name) : "";
  if (name.length < 2 || name.length > 80) {
    return NextResponse.json({ error: "Name must be between 2 and 80 characters." }, { status: 400 });
  }
  if (!isValidName(name)) {
    return NextResponse.json({ error: "Name can only contain letters, spaces, dots, hyphens and apostrophes." }, { status: 400 });
  }
  if (isPlaceholderName(name)) {
    return NextResponse.json({ error: "Please enter your real name as you'd like it shown." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: session.id }, select: { isActive: true } });
  if (!user?.isActive) {
    return NextResponse.json({ error: "Account inactive" }, { status: 401 });
  }

  const updated = await prisma.user.update({
    where: { id: session.id },
    data: { name },
    select: { id: true, name: true, email: true, role: true },
  });
  await setSessionCookie(await signSessionToken({ ...session, name: updated.name }));

  return NextResponse.json({ success: true, user: { name: updated.name } });
}
