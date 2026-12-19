import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/session";
import { prisma } from "@/lib/db/client";

export async function GET() {
  try {
    const session = await getCurrentSession();

    // Check if the authenticated user has an active subscription
    let hasActiveSubscription = false;
    let attemptedTestIds = new Set<string>();
    let inProgressTestIds = new Set<string>();
    let expiresAt: Date | null = null;

    if (session) {
      const activeSub = await prisma.subscription.findFirst({
        where: {
          userId: session.id,
          status: "ACTIVE",
          expiresAt: { gt: new Date() },
        },
      });
      hasActiveSubscription = Boolean(activeSub);
      expiresAt = activeSub?.expiresAt ?? null;

      const attempts = await prisma.attempt.findMany({
        where: { userId: session.id },
        select: { testId: true, status: true },
      });
      attemptedTestIds = new Set(attempts.filter((a) => a.status !== "IN_PROGRESS").map((a) => a.testId));
      inProgressTestIds = new Set(attempts.filter((a) => a.status === "IN_PROGRESS").map((a) => a.testId));
    }

    const tests = await prisma.test.findMany({
      where: { status: "PUBLISHED" },
      include: {
        exam: true,
        _count: { select: { questions: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const data = tests.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      examName: t.exam?.name ?? "Exam",
      type: t.type,
      durationMinutes: t.durationMinutes,
      totalQuestions: t._count?.questions ?? 0,
      totalMarks: Number(t.totalMarks),
      // Access comes from the flat plan; there is no per-test purchase.
      isPurchased: hasActiveSubscription,
      attempted: attemptedTestIds.has(t.id),
      inProgress: inProgressTestIds.has(t.id),
    }));

    return NextResponse.json({
      hasActiveSubscription,
      planExpiresAt: expiresAt,
      signedIn: Boolean(session),
      tests: data,
    });
  } catch (error) {
    console.error("Failed to fetch published tests:", error);
    return NextResponse.json({ tests: [] });
  }
}
