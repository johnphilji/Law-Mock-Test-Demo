import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, handleAuthError } from "@/lib/auth-server";
import { prisma } from "@/lib/db/client";
import { publishProblems } from "@/lib/admin/test-builder";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/admin/tests/:id — test settings plus its ordered question list. */
export async function GET(_req: NextRequest, context: Ctx) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const test = await prisma.test.findUnique({
      where: { id },
      include: {
        exam: { select: { id: true, name: true } },
        _count: { select: { attempts: true } },
        questions: {
          orderBy: { questionOrder: "asc" },
          include: {
            question: { select: { subject: { select: { name: true } }, currentVersion: true } },
            questionVersion: { include: { options: { orderBy: { displayOrder: "asc" } } } },
          },
        },
      },
    });
    if (!test) return NextResponse.json({ error: "Test not found" }, { status: 404 });

    return NextResponse.json({
      test: {
        id: test.id,
        title: test.title,
        description: test.description,
        instructions: test.instructions,
        type: test.type,
        status: test.status,
        examId: test.examId,
        examName: test.exam.name,
        durationMinutes: test.durationMinutes,
        totalMarks: Number(test.totalMarks),
        negativeMarking: Number(test.negativeMarking),
        attemptCount: test._count.attempts,
        publishedAt: test.publishedAt?.toISOString() ?? null,
        questions: test.questions.map((tq) => ({
          questionId: tq.questionId,
          order: tq.questionOrder,
          marks: Number(tq.marks),
          negativeMarks: Number(tq.negativeMarks),
          subjectName: tq.question.subject?.name ?? "General",
          version: tq.questionVersion.version,
          latestVersion: tq.question.currentVersion,
          text: tq.questionVersion.questionText,
          difficulty: tq.questionVersion.difficulty,
          optionCount: tq.questionVersion.options.length,
          hasCorrect: tq.questionVersion.options.some((o) => o.isCorrect),
        })),
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}

/** PATCH /api/admin/tests/:id — update settings and/or status. */
export async function PATCH(req: NextRequest, context: Ctx) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));

    const existing = await prisma.test.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Test not found" }, { status: 404 });

    const data: Record<string, unknown> = {};
    if (typeof body.title === "string") {
      if (!body.title.trim()) return NextResponse.json({ error: "Title is required" }, { status: 400 });
      data.title = body.title.trim();
    }
    if (typeof body.description === "string") data.description = body.description.trim() || null;
    if (typeof body.instructions === "string") data.instructions = body.instructions.trim() || null;
    if (["MOCK", "SECTIONAL", "TOPIC"].includes(body.type)) data.type = body.type;
    if (typeof body.examId === "string" && body.examId) data.examId = body.examId;
    if (body.durationMinutes !== undefined) {
      const d = Number(body.durationMinutes);
      if (!Number.isInteger(d) || d < 1 || d > 600)
        return NextResponse.json({ error: "Duration must be 1–600 minutes" }, { status: 400 });
      data.durationMinutes = d;
    }
    if (body.negativeMarking !== undefined) {
      const n = Number(body.negativeMarking);
      if (!(n >= 0 && n <= 10)) return NextResponse.json({ error: "Invalid negative marking" }, { status: 400 });
      data.negativeMarking = n;
    }
    if (body.status) {
      if (!["DRAFT", "PUBLISHED", "ARCHIVED"].includes(body.status))
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      if (body.status === "PUBLISHED") {
        const problems = await publishProblems(id);
        if (problems.length)
          return NextResponse.json({ error: "This test can't be published yet.", problems }, { status: 400 });
        data.publishedAt = new Date();
        data.archivedAt = null;
      }
      if (body.status === "ARCHIVED") data.archivedAt = new Date();
      data.status = body.status;
    }

    const test = await prisma.test.update({ where: { id }, data });
    await prisma.auditLog
      .create({
        data: {
          actorId: admin.id,
          action: body.status ? `ADMIN_TEST_${body.status}` : "ADMIN_UPDATE_TEST",
          entityType: "Test",
          entityId: id,
          metadata: JSON.parse(JSON.stringify(data)),
        },
      })
      .catch(() => {});

    return NextResponse.json({ success: true, test: { id: test.id, status: test.status } });
  } catch (error) {
    return handleAuthError(error);
  }
}
