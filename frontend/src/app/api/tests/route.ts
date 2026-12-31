import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/session";
import { prisma } from "@/lib/db/client";
import { getFreeTestId } from "@/lib/free-test";

export async function GET() {
  try {
    const session = await getCurrentSession();

    // One round trip: all queries run in parallel.
    const [activeSub, attempts, tests, freeTestId] = await Promise.all([
      session
        ? prisma.subscription.findFirst({
            where: { userId: session.id, status: "ACTIVE", expiresAt: { gt: new Date() } },
            select: { expiresAt: true },
            orderBy: { expiresAt: "desc" },
          })
        : Promise.resolve(null),
      session
        ? prisma.attempt.findMany({ where: { userId: session.id }, select: { testId: true, status: true } })
        : Promise.resolve([] as { testId: string; status: string }[]),
      prisma.test.findMany({
        where: { status: "PUBLISHED" },
        select: {
          id: true,
          title: true,
          description: true,
          type: true,
          durationMinutes: true,
          totalMarks: true,
          exam: { select: { name: true } },
          _count: { select: { questions: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      getFreeTestId(),
    ]);

    const hasActiveSubscription = Boolean(activeSub);
    const expiresAt = activeSub?.expiresAt ?? null;
    const attemptedTestIds = new Set(attempts.filter((a) => a.status !== "IN_PROGRESS").map((a) => a.testId));
    const inProgressTestIds = new Set(attempts.filter((a) => a.status === "IN_PROGRESS").map((a) => a.testId));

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
      isFree: t.id === freeTestId,
      // Signed-in students can always take the free test.
      isPurchased: hasActiveSubscription || (Boolean(session) && t.id === freeTestId),
      attempted: attemptedTestIds.has(t.id),
      inProgress: inProgressTestIds.has(t.id),
    }));

    // The free test leads the list, so new students find it straight away.
    data.sort((a, b) => Number(b.isFree) - Number(a.isFree));

    return NextResponse.json({
      hasActiveSubscription,
      planExpiresAt: expiresAt,
      signedIn: Boolean(session),
      tests: data,
    });
  } catch (error) {
    console.error("Failed to fetch published tests:", error);
    return NextResponse.json({ error: "Tests are temporarily unavailable. Please try again shortly." }, { status: 503 });
  }
}
