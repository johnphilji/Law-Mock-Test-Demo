import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { getCurrentSession } from "@/lib/session";
import { LOWEST_PLAN_PRICE_PAISE } from "@/lib/constants";
import { getFreeTestId } from "@/lib/free-test";

/**
 * GET /api/tests/:testId
 * Public test details (used by checkout and the pre-exam instructions screen).
 * Draft/archived tests are only visible to admins.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ testId: string }> }
) {
  try {
    const { testId } = await context.params;
    const session = await getCurrentSession();

    const test = await prisma.test.findUnique({
      where: { id: testId },
      include: {
        exam: true,
        _count: { select: { questions: true } },
        questions: {
          select: { marks: true, negativeMarks: true, question: { select: { subject: { select: { name: true } } } } },
        },
      },
    });

    if (!test || (test.status !== "PUBLISHED" && session?.role !== "ADMIN")) {
      return NextResponse.json({ error: "Test not found" }, { status: 404 });
    }

    // Per-section question counts, in the order sections first appear.
    const sections: { name: string; questions: number }[] = [];
    for (const tq of test.questions) {
      const name = tq.question.subject?.name ?? "General";
      const existing = sections.find((s) => s.name === name);
      if (existing) existing.questions++;
      else sections.push({ name, questions: 1 });
    }
    const totalMarks =
      Number(test.totalMarks) || test.questions.reduce((sum, tq) => sum + Number(tq.marks), 0);
    const negativeValues = Array.from(new Set(test.questions.map((tq) => Number(tq.negativeMarks))));
    const marksPerQuestion = Array.from(new Set(test.questions.map((tq) => Number(tq.marks))));

    let inProgress: { expiresAt: string } | null = null;
    if (session) {
      const attempt = await prisma.attempt.findFirst({
        where: { userId: session.id, testId, status: "IN_PROGRESS", expiresAt: { gt: new Date() } },
        select: { expiresAt: true },
      });
      if (attempt) inProgress = { expiresAt: attempt.expiresAt.toISOString() };
    }

    return NextResponse.json({
      test: {
        id: test.id,
        title: test.title,
        examName: test.exam?.name ?? "Exam",
        type: test.type,
        durationMinutes: test.durationMinutes,
        totalQuestions: test._count?.questions ?? 0,
        totalMarks,
        marksPerQuestion: marksPerQuestion.length === 1 ? marksPerQuestion[0] : null,
        negativeMarks:
          negativeValues.length === 1 ? negativeValues[0] : Number(test.negativeMarking) || null,
        sections,
        instructions: test.instructions,
        pricePaise: LOWEST_PLAN_PRICE_PAISE,
        discountedPricePaise: null,
        isFree: (await getFreeTestId()) === test.id,
      },
      candidateName: session?.name ?? null,
      inProgress,
    });
  } catch (error) {
    console.error("Failed to fetch test details:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
