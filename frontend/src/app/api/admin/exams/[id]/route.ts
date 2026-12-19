import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, handleAuthError } from "@/lib/auth-server";
import { prisma } from "@/lib/db/client";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/admin/exams/:id — exam settings with its subjects and tests. */
export async function GET(_req: NextRequest, context: Ctx) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const exam = await prisma.exam.findUnique({
      where: { id },
      include: {
        subjects: {
          orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
          include: { _count: { select: { questions: true, topics: true } } },
        },
        tests: {
          orderBy: { createdAt: "desc" },
          include: { _count: { select: { questions: true, attempts: true } } },
        },
      },
    });
    if (!exam) return NextResponse.json({ error: "Exam not found" }, { status: 404 });

    return NextResponse.json({
      exam: {
        id: exam.id,
        name: exam.name,
        slug: exam.slug,
        description: exam.description,
        isActive: exam.isActive,
        createdAt: exam.createdAt,
        subjects: exam.subjects.map((s) => ({
          id: s.id,
          name: s.name,
          isActive: s.isActive,
          questionCount: s._count.questions,
          topicCount: s._count.topics,
        })),
        tests: exam.tests.map((t) => ({
          id: t.id,
          title: t.title,
          type: t.type,
          status: t.status,
          durationMinutes: t.durationMinutes,
          totalMarks: Number(t.totalMarks),
          questionCount: t._count.questions,
          attemptCount: t._count.attempts,
          createdAt: t.createdAt,
        })),
      },
    });
  } catch (error) {
    return handleAuthError(error);
  }
}
