import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, handleAuthError } from "@/lib/auth-server";
import { prisma } from "@/lib/db/client";
import { recomputeTotalMarks, renumber } from "@/lib/admin/test-builder";

type Ctx = { params: Promise<{ id: string }> };

/**
 * POST /api/admin/tests/:id/questions  { questionIds: string[], marks?, negativeMarks? }
 * Appends bank questions to the test, locked to their current version.
 * Attempts already started keep their own snapshot, so this is safe at any time.
 */
export async function POST(req: NextRequest, context: Ctx) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const ids: string[] = Array.isArray(body.questionIds) ? body.questionIds.filter((x: unknown) => typeof x === "string") : [];
    if (ids.length === 0) return NextResponse.json({ error: "Select at least one question" }, { status: 400 });

    const test = await prisma.test.findUnique({ where: { id }, select: { id: true, negativeMarking: true } });
    if (!test) return NextResponse.json({ error: "Test not found" }, { status: 404 });

    const marks = Number(body.marks ?? 1);
    const negativeMarks = Number(body.negativeMarks ?? test.negativeMarking ?? 0);

    const added = await prisma.$transaction(async (tx) => {
      const already = new Set(
        (await tx.testQuestion.findMany({ where: { testId: id }, select: { questionId: true } })).map((r) => r.questionId)
      );
      const questions = await tx.question.findMany({
        where: { id: { in: ids.filter((q) => !already.has(q)) }, isActive: true },
        include: { versions: { orderBy: { version: "desc" }, take: 1 } },
      });
      const max = await tx.testQuestion.aggregate({ where: { testId: id }, _max: { questionOrder: true } });
      let order = max._max.questionOrder ?? 0;
      // Keep the admin's selection order.
      const byId = new Map(questions.map((q) => [q.id, q]));
      let count = 0;
      for (const qid of ids) {
        const q = byId.get(qid);
        const v = q?.versions[0];
        if (!q || !v) continue;
        order += 1;
        await tx.testQuestion.create({
          data: { testId: id, questionId: q.id, questionVersionId: v.id, questionOrder: order, marks, negativeMarks },
        });
        count++;
      }
      await recomputeTotalMarks(tx, id);
      return count;
    });

    return NextResponse.json({ success: true, added });
  } catch (error) {
    return handleAuthError(error);
  }
}

/**
 * PUT /api/admin/tests/:id/questions
 *   { order?: string[] }                                  — reorder by questionId
 *   { updates?: { questionId, marks?, negativeMarks? }[] } — change marks
 *   { applyToAll?: { marks?, negativeMarks? } }            — same marks for every question
 */
export async function PUT(req: NextRequest, context: Ctx) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));

    await prisma.$transaction(async (tx) => {
      if (body.applyToAll) {
        const d: Record<string, number> = {};
        if (body.applyToAll.marks !== undefined) d.marks = Number(body.applyToAll.marks);
        if (body.applyToAll.negativeMarks !== undefined) d.negativeMarks = Number(body.applyToAll.negativeMarks);
        await tx.testQuestion.updateMany({ where: { testId: id }, data: d });
      }
      if (Array.isArray(body.updates)) {
        for (const u of body.updates) {
          const d: Record<string, number> = {};
          if (u.marks !== undefined) d.marks = Number(u.marks);
          if (u.negativeMarks !== undefined) d.negativeMarks = Number(u.negativeMarks);
          await tx.testQuestion.update({ where: { testId_questionId: { testId: id, questionId: u.questionId } }, data: d });
        }
      }
      if (Array.isArray(body.order)) await renumber(tx, id, body.order);
      await recomputeTotalMarks(tx, id);
    }, { timeout: 30000 });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleAuthError(error);
  }
}

/** DELETE /api/admin/tests/:id/questions?questionId=… — remove one question. */
export async function DELETE(req: NextRequest, context: Ctx) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const questionId = new URL(req.url).searchParams.get("questionId");
    if (!questionId) return NextResponse.json({ error: "questionId is required" }, { status: 400 });

    await prisma.$transaction(async (tx) => {
      await tx.testQuestion.delete({ where: { testId_questionId: { testId: id, questionId } } });
      await renumber(tx, id);
      await recomputeTotalMarks(tx, id);
    }, { timeout: 30000 });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleAuthError(error);
  }
}
