import { NextRequest, NextResponse } from "next/server";
import { requireAuth, handleAuthError } from "@/lib/auth-server";
import { prisma } from "@/lib/db/client";

const MAX_WORDS = 100;

/**
 * POST /api/attempts/:attemptId/objection  { questionId, text }
 * Records a candidate's objection to a question as a QUESTION_ISSUE support
 * ticket, which shows up in Admin → Objections. One objection per question per
 * attempt; re-submitting adds the new text to the same ticket.
 */
export async function POST(req: NextRequest, context: { params: Promise<{ attemptId: string }> }) {
  try {
    const user = await requireAuth();
    const { attemptId } = await context.params;
    const body = await req.json().catch(() => ({}));
    const questionId = String(body.questionId ?? "");
    const text = String(body.text ?? "").trim();

    if (!questionId || !text) {
      return NextResponse.json({ error: "Please describe your concern." }, { status: 400 });
    }
    if (text.split(/\s+/).length > MAX_WORDS) {
      return NextResponse.json({ error: `Please keep it under ${MAX_WORDS} words.` }, { status: 400 });
    }

    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      include: { test: { select: { title: true } }, questions: { where: { questionId }, take: 1 } },
    });
    if (!attempt || attempt.userId !== user.id) {
      return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
    }
    const aq = attempt.questions[0];
    if (!aq) {
      return NextResponse.json({ error: "Question does not belong to this attempt" }, { status: 400 });
    }

    // The ids are kept in the subject so admins can locate the exact question version.
    const subject = `Objection: ${attempt.test.title} — Q${aq.displayOrder} [attempt ${attempt.id.slice(0, 8)} · q ${questionId.slice(0, 8)}]`;
    const message = `${text}\n\n— Attempt ${attempt.id}, question ${questionId}, version ${aq.questionVersionId}`;

    const existing = await prisma.supportTicket.findFirst({
      where: { userId: user.id, category: "QUESTION_ISSUE", subject },
      select: { id: true },
    });

    const ticketId = existing
      ? existing.id
      : (
          await prisma.supportTicket.create({
            data: { userId: user.id, category: "QUESTION_ISSUE", subject, priority: "MEDIUM" },
            select: { id: true },
          })
        ).id;

    await prisma.supportMessage.create({ data: { ticketId, senderId: user.id, message } });

    return NextResponse.json({ success: true, ticketId });
  } catch (error) {
    return handleAuthError(error);
  }
}
