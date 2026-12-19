import { NextResponse } from "next/server";
import { requireAdmin, handleAuthError } from "@/lib/auth-server";
import { prisma } from "@/lib/db/client";

export async function GET() {
  try {
    await requireAdmin();

    const startOfToday = new Date();
    // Midnight in India (IST, UTC+5:30), whatever the server's own time zone is.
    {
      const istOffset = 330 * 60 * 1000;
      const istNow = new Date(Date.now() + istOffset);
      istNow.setUTCHours(0, 0, 0, 0);
      startOfToday.setTime(istNow.getTime() - istOffset);
    }

    const [
      totalStudents,
      activeStudents,
      publishedExams,
      publishedMockTests,
      draftMockTests,
      totalAttempts,
      completedAttempts,
      activeSubscriptions,
      capturedRevenueAgg,
      todayRevenueAgg,
      refundedRevenueAgg,
      recentStudents,
      recentPayments,
      recentAttempts,
      recentTests,
    ] = await Promise.all([
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.user.count({ where: { role: "STUDENT", isActive: true } }),
      prisma.exam.count({ where: { isActive: true } }),
      prisma.test.count({ where: { status: "PUBLISHED" } }),
      prisma.test.count({ where: { status: "DRAFT" } }),
      prisma.attempt.count(),
      prisma.attempt.count({ where: { status: "SUBMITTED" } }),
      prisma.subscription.count({
        where: { status: "ACTIVE", expiresAt: { gt: new Date() } },
      }),
      prisma.payment.aggregate({
        where: { status: "CAPTURED" },
        _sum: { amountPaise: true },
      }),
      prisma.payment.aggregate({
        where: {
          status: "CAPTURED",
          createdAt: { gte: startOfToday },
        },
        _sum: { amountPaise: true },
      }),
      prisma.payment.aggregate({
        where: { status: "REFUNDED" },
        _sum: { amountPaise: true },
      }),
      prisma.user.findMany({
        where: { role: "STUDENT" },
        take: 5,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          isEmailVerified: true,
          isActive: true,
          createdAt: true,
        },
      }),
      prisma.payment.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: { name: true, email: true },
          },
        },
      }),
      prisma.attempt.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: { name: true, email: true },
          },
          test: {
            select: { title: true },
          },
        },
      }),
      prisma.test.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          exam: true,
          _count: { select: { questions: true, attempts: true } },
        },
      }),
    ]);

    const formattedPayments = recentPayments.map((p) => ({
      id: p.id,
      orderId: p.razorpayOrderId,
      userName: p.user?.name ?? "Student",
      userEmail: p.user?.email ?? "",
      amountPaise: p.amountPaise,
      status: p.status,
      createdAt: p.createdAt.toISOString(),
    }));

    const formattedStudents = recentStudents.map((s) => ({
      id: s.id,
      name: s.name,
      email: s.email,
      isEmailVerified: s.isEmailVerified,
      isActive: s.isActive,
      createdAt: s.createdAt.toISOString(),
    }));

    const formattedAttempts = recentAttempts.map((a) => ({
      id: a.id,
      userName: a.user?.name ?? "Student",
      userEmail: a.user?.email ?? "",
      testTitle: a.test?.title ?? "Mock Test",
      status: a.status,
      score: a.score !== null ? Number(a.score) : null,
      totalMarks: a.totalMarks !== null ? Number(a.totalMarks) : null,
      percentage: a.percentage !== null ? Number(a.percentage) : null,
      submittedAt: a.submittedAt ? a.submittedAt.toISOString() : null,
      createdAt: a.createdAt.toISOString(),
    }));

    const formattedTests = recentTests.map((t) => ({
      id: t.id,
      title: t.title,
      examName: t.exam?.name ?? "General",
      type: t.type,
      totalQuestions: t._count.questions,
      attemptCount: t._count.attempts,
      durationMinutes: t.durationMinutes,
      status: t.status,
    }));

    // Last 14 days (IST calendar days) of captured revenue and completed attempts.
    const DAYS = 14;
    const IST_MS = 330 * 60 * 1000;
    const dayKey = (d: Date) => new Date(d.getTime() + IST_MS).toISOString().slice(0, 10);
    const todayKey = dayKey(new Date());
    const since = new Date(Date.parse(todayKey + "T00:00:00Z") - IST_MS - (DAYS - 1) * 86_400_000);
    const [paidRows, attemptRows] = await Promise.all([
      prisma.payment.findMany({ where: { status: "CAPTURED", createdAt: { gte: since } }, select: { amountPaise: true, createdAt: true } }),
      prisma.attempt.findMany({
        where: { status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] }, submittedAt: { gte: since } },
        select: { submittedAt: true },
      }),
    ]);
    const daily = Array.from({ length: DAYS }, (_, i) => ({
      date: dayKey(new Date(since.getTime() + IST_MS / 2 + i * 86_400_000)),
      revenuePaise: 0,
      attempts: 0,
    }));
    const byDate = new Map(daily.map((d) => [d.date, d]));
    for (const p of paidRows) {
      const d = byDate.get(dayKey(p.createdAt));
      if (d) d.revenuePaise += p.amountPaise;
    }
    for (const a of attemptRows) {
      const d = a.submittedAt && byDate.get(dayKey(a.submittedAt));
      if (d) d.attempts += 1;
    }

    return NextResponse.json({
      daily,
      stats: {
        totalStudents,
        activeStudents,
        publishedExams,
        publishedMockTests,
        draftMockTests,
        totalAttempts,
        completedAttempts,
        activeSubscriptions,
        todayRevenuePaise: todayRevenueAgg._sum.amountPaise ?? 0,
        totalRevenuePaise: capturedRevenueAgg._sum.amountPaise ?? 0,
        refundedRevenuePaise: refundedRevenueAgg._sum.amountPaise ?? 0,
      },
      recentPayments: formattedPayments,
      recentStudents: formattedStudents,
      recentAttempts: formattedAttempts,
      recentTests: formattedTests,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
