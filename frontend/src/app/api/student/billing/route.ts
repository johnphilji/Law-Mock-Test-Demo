import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/session";
import { prisma } from "@/lib/db/client";
import { SUBSCRIPTION_DURATION_DAYS, SUBSCRIPTION_PRICE_PAISE } from "@/lib/constants";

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
    plan: {
      pricePaise: SUBSCRIPTION_PRICE_PAISE,
      durationDays: SUBSCRIPTION_DURATION_DAYS,
      publishedTests,
    },
    emailVerified: user?.isEmailVerified ?? false,
    active: active?.expiresAt
      ? {
          startedAt: active.startedAt,
          expiresAt: active.expiresAt,
          daysLeft: Math.ceil((active.expiresAt.getTime() - now.getTime()) / 86_400_000),
        }
      : null,
    payments,
  });
}
