import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, handleAuthError } from "@/lib/auth-server";
import { prisma } from "@/lib/db/client";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/admin/users/:id — a student's profile, attempts, payments and plans. */
export async function GET(_req: NextRequest, context: Ctx) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        isEmailVerified: true,
        isPhoneVerified: true,
        createdAt: true,
        lastLoginAt: true,
        accounts: { select: { provider: true } },
      },
    });
    if (!user) return NextResponse.json({ error: "Student not found" }, { status: 404 });

    const [attempts, payments, subscriptions, tickets] = await Promise.all([
      prisma.attempt.findMany({
        where: { userId: id },
        orderBy: { startedAt: "desc" },
        take: 100,
        include: { test: { select: { id: true, title: true, exam: { select: { name: true } } } } },
      }),
      prisma.payment.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 50 }),
      prisma.subscription.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 50 }),
      prisma.supportTicket.count({ where: { userId: id } }),
    ]);

    const submitted = attempts.filter((a) => a.status !== "IN_PROGRESS" && a.percentage !== null);
    const avg = submitted.length
      ? submitted.reduce((s, a) => s + Number(a.percentage), 0) / submitted.length
      : null;
    const best = submitted.length ? Math.max(...submitted.map((a) => Number(a.percentage))) : null;
    const now = new Date();
    const activePlan = subscriptions.find(
      (s) => s.status === "ACTIVE" && s.expiresAt && s.expiresAt > now,
    );

    return NextResponse.json({
      user: {
        ...user,
        providers: [...new Set(user.accounts.map((a) => a.provider))],
        accounts: undefined,
      },
      stats: {
        attempts: attempts.length,
        submitted: submitted.length,
        averagePercentage: avg,
        bestPercentage: best,
        totalPaidPaise: payments
          .filter((p) => p.status === "CAPTURED")
          .reduce((s, p) => s + p.amountPaise, 0),
        supportTickets: tickets,
        activePlanExpiresAt: activePlan?.expiresAt ?? null,
      },
      attempts: attempts.map((a) => ({
        id: a.id,
        testId: a.testId,
        testTitle: a.test.title,
        examName: a.test.exam.name,
        status: a.status,
        startedAt: a.startedAt,
        submittedAt: a.submittedAt,
        score: a.score === null ? null : Number(a.score),
        totalMarks: a.totalMarks === null ? null : Number(a.totalMarks),
        percentage: a.percentage === null ? null : Number(a.percentage),
        correctCount: a.correctCount,
        incorrectCount: a.incorrectCount,
        timeTakenSeconds: a.timeTakenSeconds,
      })),
      payments: payments.map((p) => ({
        id: p.id,
        orderId: p.razorpayOrderId,
        paymentId: p.razorpayPaymentId,
        amountPaise: p.amountPaise,
        status: p.status,
        failureReason: p.failureReason,
        createdAt: p.createdAt,
      })),
      subscriptions: subscriptions.map((s) => ({
        id: s.id,
        status: s.status,
        startedAt: s.startedAt,
        expiresAt: s.expiresAt,
        createdAt: s.createdAt,
      })),
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
