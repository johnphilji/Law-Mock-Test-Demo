import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/session";
import { prisma } from "@/lib/db/client";
import { PLANS } from "@/lib/constants";

/** GET /api/student/billing — the signed-in student's plan status and payment history. */
export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const now = new Date();
  const [user, active, payments, publishedTests] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.id }, select: { isEmailVerified: true, name: true, email: true } }),
    prisma.subscription.findFirst({
      where: { userId: session.id, status: "ACTIVE", expiresAt: { gt: now } },
      orderBy: { expiresAt: "desc" },
    }),
    prisma.payment.findMany({
      where: { userId: session.id, status: { in: ["CAPTURED", "FAILED", "REFUNDED"] } },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, amountPaise: true, status: true, createdAt: true, razorpayPaymentId: true },
    }),
    prisma.test.count({ where: { status: "PUBLISHED" } }),
  ]);

  return NextResponse.json({
    plans: PLANS.map((p) => ({ id: p.id, name: p.name, durationDays: p.durationDays, pricePaise: p.pricePaise })),
    publishedTests,
    emailVerified: user?.isEmailVerified ?? false,
    active: active?.expiresAt
      ? {
          startedAt: active.startedAt,
          totalDays: Math.max(1, Math.round((active.expiresAt.getTime() - (active.startedAt ?? active.createdAt).getTime()) / 86_400_000)),
          expiresAt: active.expiresAt,
          daysLeft: Math.ceil((active.expiresAt.getTime() - now.getTime()) / 86_400_000),
        }
      : null,
    payments,
  });
}
