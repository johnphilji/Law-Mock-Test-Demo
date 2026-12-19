import { prisma } from "@/lib/db/client";
import type { Prisma } from "@prisma/client";

type Tx = Prisma.TransactionClient | typeof prisma;

/** Keeps Test.totalMarks equal to the sum of its question marks. */
export async function recomputeTotalMarks(tx: Tx, testId: string) {
  const agg = await tx.testQuestion.aggregate({ where: { testId }, _sum: { marks: true } });
  await tx.test.update({ where: { id: testId }, data: { totalMarks: agg._sum.marks ?? 0 } });
}

/** Rewrites questionOrder as 1..n, optionally in a new order given by question id. */
export async function renumber(tx: Tx, testId: string, orderedQuestionIds?: string[]) {
  const rows = await tx.testQuestion.findMany({ where: { testId }, orderBy: { questionOrder: "asc" } });
  const order = orderedQuestionIds
    ? [
        ...orderedQuestionIds.filter((id) => rows.some((r) => r.questionId === id)),
        ...rows.filter((r) => !orderedQuestionIds.includes(r.questionId)).map((r) => r.questionId),
      ]
    : rows.map((r) => r.questionId);
  for (const [i, qid] of order.entries()) {
    await tx.testQuestion.update({
      where: { testId_questionId: { testId, questionId: qid } },
      data: { questionOrder: i + 1 },
    });
  }
}

/** Problems that must be fixed before a test can be published. Empty = OK. */
export async function publishProblems(testId: string): Promise<string[]> {
  const tqs = await prisma.testQuestion.findMany({
    where: { testId },
    orderBy: { questionOrder: "asc" },
    include: { questionVersion: { include: { options: true } } },
  });
  const problems: string[] = [];
  if (tqs.length === 0) problems.push("Add at least one question before publishing.");
  for (const tq of tqs) {
    const opts = tq.questionVersion.options;
    if (opts.length < 2) problems.push(`Q${tq.questionOrder} has fewer than 2 options.`);
    else if (opts.filter((o) => o.isCorrect).length !== 1)
      problems.push(`Q${tq.questionOrder} must have exactly one correct option.`);
  }
  return problems;
}
