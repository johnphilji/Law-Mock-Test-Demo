import { NextRequest, NextResponse } from "next/server";
import { requireAuth, handleAuthError } from "@/lib/auth-server";
import { prisma } from "@/lib/db/client";
import { getFreeTestId } from "@/lib/free-test";

export async function POST(request: NextRequest, context: { params: Promise<{ testId: string }> }) {
  try {
    const user = await requireAuth();
    const { testId } = await context.params;

    const now = new Date();

    // Load the paper, the student's plan and any unfinished attempt in one round trip.
    const [test, activeSubscription, existingAttempt] = await Promise.all([
      prisma.test.findUnique({
        where: { id: testId },
        include: {
          exam: true,
          questions: {
            include: {
              question: { include: { subject: true } },
              // The version locked into the test when the question was added —
              // later edits in the question bank must not change a published paper.
              questionVersion: {
                include: { options: { orderBy: { displayOrder: "asc" } } },
              },
            },
            orderBy: { questionOrder: "asc" },
          },
        },
      }),
      user.role === "ADMIN"
        ? Promise.resolve(null)
        : prisma.subscription.findFirst({
            where: { userId: user.id, status: "ACTIVE", expiresAt: { gt: now } },
            select: { id: true },
          }),
      prisma.attempt.findFirst({
        where: {
          userId: user.id,
          testId,
          status: "IN_PROGRESS",
          expiresAt: { gt: now },
        },
        include: {
          snapshot: true,
          answers: true,
        },
      }),
    ]);

    if (!test) {
      return NextResponse.json({ error: "Test not found" }, { status: 404 });
    }

    if (test.status !== "PUBLISHED" && user.role !== "ADMIN") {
      return NextResponse.json({ error: "This test is not currently available" }, { status: 403 });
    }

    if (!test.questions || test.questions.length === 0) {
      return NextResponse.json({ error: "This test has no questions yet" }, { status: 400 });
    }

    // Access: an active plan is needed to start a test. An attempt that is already
    // running may always be finished, even if the plan lapsed mid-exam.
    // Access: the free test and running attempts need no plan.
    const isFreeTest = !activeSubscription && !existingAttempt && user.role !== "ADMIN" ? (await getFreeTestId()) === test.id : false;
    if (user.role !== "ADMIN" && !activeSubscription && !existingAttempt && !isFreeTest) {
      return NextResponse.json(
        { error: "You need an active plan to take this test.", code: "PLAN_REQUIRED" },
        { status: 403 },
      );
    }

    let attempt = existingAttempt;

    // 3. If no active attempt, create a new one with snapshot
    if (!attempt) {
      const durationMs = test.durationMinutes * 60 * 1000;
      const expiresAt = new Date(now.getTime() + durationMs);

      // Build questions snapshot (which stores correct answers safely server-side)
      const snapshotQuestions = test.questions.map((tq) => {
        const v = tq.questionVersion;
        const opts = v?.options || [];
        return {
          questionId: tq.question.id,
          questionVersionId: v ? v.id : "",
          marks: Number(tq.marks),
          negativeMarks: Number(tq.negativeMarks),
          options: opts.map((opt) => ({
            optionKey: opt.optionKey,
            optionText: opt.optionText,
            isCorrect: opt.isCorrect,
            displayOrder: opt.displayOrder,
          })),
        };
      });

      const testConfig = {
        testId: test.id,
        title: test.title,
        durationMinutes: test.durationMinutes,
        totalMarks: Number(test.totalMarks),
        negativeMarking: Number(test.negativeMarking),
        examName: test.exam.name,
      };

      attempt = await prisma.$transaction(async (tx) => {
        const newAttempt = await tx.attempt.create({
          data: {
            userId: user.id,
            testId: test.id,
            status: "IN_PROGRESS",
            startedAt: now,
            expiresAt,
          },
        });

        await tx.attemptSnapshot.create({
          data: {
            attemptId: newAttempt.id,
            testConfig,
            questionsSnapshot: { questions: snapshotQuestions },
          },
        });

        // Create attempt question linkages
        await tx.attemptQuestion.createMany({
          data: test.questions.map((tq, idx) => ({
            attemptId: newAttempt.id,
            questionId: tq.question.id,
            questionVersionId: tq.questionVersionId,
            displayOrder: tq.questionOrder || idx + 1,
          })),
        });

        return tx.attempt.findUnique({
          where: { id: newAttempt.id },
          include: {
            snapshot: true,
            answers: true,
          },
        });
      });
    }

    if (!attempt) {
      return NextResponse.json({ error: "Failed to initialize exam attempt" }, { status: 500 });
    }

    // 4. SANITIZE questions before sending to client:
    // Strips correct answers, explanations, and internal IDs
    // Built from this attempt's own question list (fixed when it started), so a
    // resumed attempt shows the same paper even if the test was edited meanwhile.
    const attemptQuestions = await prisma.attemptQuestion.findMany({
      where: { attemptId: attempt.id },
      orderBy: { displayOrder: "asc" },
      include: {
        question: { select: { subject: { select: { name: true } } } },
        questionVersion: { include: { options: { orderBy: { displayOrder: "asc" } } } },
      },
    });
    const snapshot = (attempt.snapshot?.questionsSnapshot ?? { questions: [] }) as {
      questions: { questionId: string; marks: number; negativeMarks: number }[];
    };
    const marksById = new Map(snapshot.questions.map((q) => [q.questionId, q]));
    const sanitizedQuestions = attemptQuestions.map((aq, idx) => ({
      id: aq.questionId,
      order: idx + 1,
      subject: aq.question.subject?.name || "General",
      text: aq.questionVersion.questionText,
      marks: Number(marksById.get(aq.questionId)?.marks ?? 1),
      negativeMarks: Number(marksById.get(aq.questionId)?.negativeMarks ?? 0),
      options: aq.questionVersion.options.map((opt) => ({
        key: opt.optionKey,
        text: opt.optionText,
      })),
    }));

    // Map existing answers if resuming
    const savedAnswers: Record<string, string> = {};
    const savedMarked: string[] = [];
    const visited: string[] = [];
    if (attempt.answers) {
      for (const ans of attempt.answers) {
        visited.push(ans.questionId);
        if (ans.selectedOptionKey) {
          savedAnswers[ans.questionId] = ans.selectedOptionKey;
        }
        if (ans.isMarkedForReview) {
          savedMarked.push(ans.questionId);
        }
      }
    }

    const remainingSeconds = Math.max(
      0,
      Math.floor((attempt.expiresAt.getTime() - Date.now()) / 1000),
    );

    return NextResponse.json({
      attemptId: attempt.id,
      testTitle: test.title,
      examName: test.exam.name,
      durationMinutes: test.durationMinutes,
      expiresAt: attempt.expiresAt.toISOString(),
      remainingSeconds,
      questions: sanitizedQuestions,
      savedAnswers,
      savedMarked,
      visited,
      candidateName: user.name,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
