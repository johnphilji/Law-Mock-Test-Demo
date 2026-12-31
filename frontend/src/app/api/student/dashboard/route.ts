import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/session";
import { prisma } from "@/lib/db/client";
import { getFreeTestId } from "@/lib/free-test";

/** GET /api/student/dashboard — everything the student home page shows. */
export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const [user, attempts, activeSub, publishedTests, freeTestId] = await Promise.all([
      prisma.user.findUnique({ where: { id: session.id }, select: { name: true, email: true, isEmailVerified: true } }),
      prisma.attempt.findMany({
        where: { userId: session.id },
        include: { test: { select: { id: true, title: true, durationMinutes: true, exam: { select: { name: true } } } } },
        orderBy: { startedAt: "desc" },
      }),
      prisma.subscription.findFirst({
        where: { userId: session.id, status: "ACTIVE", expiresAt: { gt: now } },
        orderBy: { expiresAt: "desc" },
      }),
      prisma.test.findMany({
        where: { status: "PUBLISHED" },
        include: { exam: { select: { name: true } }, _count: { select: { questions: true } } },
        orderBy: { createdAt: "desc" },
      }),
      getFreeTestId(),
    ]);

    const completed = attempts.filter(
      (a) => (a.status === "SUBMITTED" || a.status === "AUTO_SUBMITTED") && a.percentage !== null,
    );
    const pct = completed.map((a) => Number(a.percentage));
    const averagePercentage = pct.length ? Math.round((pct.reduce((s, x) => s + x, 0) / pct.length) * 10) / 10 : null;
    const bestPercentage = pct.length ? Math.round(Math.max(...pct) * 10) / 10 : null;

    // Percentile of this student's average among all completed attempts on the platform.
    let percentile: number | null = null;
    if (averagePercentage !== null) {
      const [below, total] = await Promise.all([
        prisma.attempt.count({
          where: { status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] }, percentage: { lt: averagePercentage } },
        }),
        prisma.attempt.count({ where: { status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] }, percentage: { not: null } } }),
      ]);
      percentile = total >= 5 ? Math.round((below / total) * 100) : null;
    }

    const inProgress = attempts.find((a) => a.status === "IN_PROGRESS" && a.expiresAt > now) ?? null;
    const attemptedIds = new Set(completed.map((a) => a.testId));

    return NextResponse.json({
      user: { name: user?.name ?? "Student", email: user?.email ?? "", isEmailVerified: user?.isEmailVerified ?? false },
      plan: activeSub?.expiresAt
        ? { active: true, expiresAt: activeSub.expiresAt, daysLeft: Math.ceil((activeSub.expiresAt.getTime() - now.getTime()) / 86_400_000) }
        : { active: false, expiresAt: null, daysLeft: 0 },
      stats: {
        testsCompleted: new Set(completed.map((a) => a.testId)).size,
        attemptsCompleted: completed.length,
        publishedTests: publishedTests.length,
        averagePercentage,
        bestPercentage,
        percentile,
      },
      inProgress: inProgress
        ? {
            testId: inProgress.testId,
            title: inProgress.test.title,
            examName: inProgress.test.exam.name,
            expiresAt: inProgress.expiresAt,
          }
        : null,
      recentResults: completed.slice(0, 6).map((a) => ({
        attemptId: a.id,
        testId: a.testId,
        title: a.test.title,
        examName: a.test.exam.name,
        submittedAt: a.submittedAt ?? a.updatedAt,
        score: Number(a.score ?? 0),
        totalMarks: Number(a.totalMarks ?? 0),
        percentage: Number(a.percentage),
        correct: a.correctCount ?? 0,
        incorrect: a.incorrectCount ?? 0,
      })),
      // Every published test with this student's status on it: running first, then new, then done.
      myTests: publishedTests
        .map((t) => ({
          id: t.id,
          title: t.title,
          examName: t.exam.name,
          type: t.type,
          durationMinutes: t.durationMinutes,
          totalQuestions: t._count.questions,
          totalMarks: Number(t.totalMarks),
          isFree: t.id === freeTestId,
          status: (t.id === inProgress?.testId ? "in_progress" : attemptedIds.has(t.id) ? "completed" : "new") as
            | "in_progress"
            | "completed"
            | "new",
        }))
        .sort(
          (x, y) =>
            ({ in_progress: 0, new: 1, completed: 2 })[x.status] - ({ in_progress: 0, new: 1, completed: 2 })[y.status] ||
            Number(y.isFree) - Number(x.isFree),
        )
        .slice(0, 6),
    });
  } catch (error) {
    console.error("Student dashboard API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
