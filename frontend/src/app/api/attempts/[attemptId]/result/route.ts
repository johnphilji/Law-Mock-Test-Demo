import { NextRequest, NextResponse } from "next/server";
import { requireAuth, handleAuthError } from "@/lib/auth-server";
import { prisma } from "@/lib/db/client";

interface SnapshotOption {
  optionKey: string;
  optionText: string;
  isCorrect: boolean;
}
interface SnapshotQuestion {
  questionId: string;
  questionVersionId: string;
  marks: number;
  negativeMarks: number;
  options: SnapshotOption[];
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const user = await requireAuth();
    const { attemptId } = await context.params;

    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        test: { include: { exam: true } },
        snapshot: true,
        answers: true,
      },
    });

    if (!attempt) {
      return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
    }
    if (attempt.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Access denied to these results" }, { status: 403 });
    }
    if (attempt.status !== "SUBMITTED" && attempt.status !== "AUTO_SUBMITTED") {
      return NextResponse.json({ error: "This test hasn't been submitted yet" }, { status: 400 });
    }

    // Only now that the exam is submitted are correct answers and explanations revealed.
    const snapshotQuestions =
      ((attempt.snapshot?.questionsSnapshot as { questions?: SnapshotQuestion[] } | null)?.questions ?? []);
    const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a.selectedOptionKey]));

    const [versions, questions] = await Promise.all([
      prisma.questionVersion.findMany({
        where: { id: { in: snapshotQuestions.map((q) => q.questionVersionId) } },
        select: { id: true, questionText: true, explanation: true },
      }),
      prisma.question.findMany({
        where: { id: { in: snapshotQuestions.map((q) => q.questionId) } },
        select: { id: true, subject: { select: { name: true } } },
      }),
    ]);
    const versionById = new Map(versions.map((v) => [v.id, v]));
    const subjectById = new Map(questions.map((q) => [q.id, q.subject?.name ?? "General"]));

    const subjects = new Map<string, { subject: string; total: number; correct: number; incorrect: number; unanswered: number; marks: number; maxMarks: number }>();

    const review = snapshotQuestions.map((sq, idx) => {
      const selectedOptionKey = answerMap.get(sq.questionId) ?? null;
      const correctOptionKey = sq.options.find((o) => o.isCorrect)?.optionKey ?? "";
      const isUnanswered = selectedOptionKey === null;
      const isCorrect = !isUnanswered && selectedOptionKey === correctOptionKey;
      const marks = Number(sq.marks);
      const negativeMarks = Number(sq.negativeMarks);
      const awarded = isUnanswered ? 0 : isCorrect ? marks : -negativeMarks;
      const subject = subjectById.get(sq.questionId) ?? "General";
      const v = versionById.get(sq.questionVersionId);

      const s = subjects.get(subject) ?? { subject, total: 0, correct: 0, incorrect: 0, unanswered: 0, marks: 0, maxMarks: 0 };
      s.total += 1;
      s.maxMarks += marks;
      s.marks += awarded;
      if (isUnanswered) s.unanswered += 1;
      else if (isCorrect) s.correct += 1;
      else s.incorrect += 1;
      subjects.set(subject, s);

      return {
        questionId: sq.questionId,
        order: idx + 1,
        subject,
        questionText: v?.questionText ?? "",
        explanation: v?.explanation ?? "",
        marks,
        negativeMarks,
        awarded,
        options: sq.options.map((o) => ({ key: o.optionKey, text: o.optionText, isCorrect: o.isCorrect })),
        selectedOptionKey,
        correctOptionKey,
        isCorrect,
        isUnanswered,
      };
    });

    // Rank among every completed attempt of this test.
    const score = Number(attempt.score ?? 0);
    const [higher, totalCandidates] = await Promise.all([
      prisma.attempt.count({
        where: { testId: attempt.testId, status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] }, score: { gt: score } },
      }),
      prisma.attempt.count({ where: { testId: attempt.testId, status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] } } }),
    ]);

    return NextResponse.json({
      attemptId: attempt.id,
      testId: attempt.testId,
      testTitle: attempt.test.title,
      examName: attempt.test.exam.name,
      status: attempt.status,
      score,
      totalMarks: Number(attempt.totalMarks),
      percentage: Number(attempt.percentage),
      correctCount: attempt.correctCount ?? 0,
      incorrectCount: attempt.incorrectCount ?? 0,
      unansweredCount: attempt.unansweredCount ?? 0,
      timeTakenSeconds: attempt.timeTakenSeconds ?? 0,
      durationMinutes: attempt.test.durationMinutes,
      submittedAt: attempt.submittedAt?.toISOString() ?? attempt.updatedAt.toISOString(),
      rank: higher + 1,
      totalCandidates,
      subjects: [...subjects.values()].map((s) => ({ ...s, marks: Math.round(s.marks * 100) / 100 })),
      questions: review,
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
