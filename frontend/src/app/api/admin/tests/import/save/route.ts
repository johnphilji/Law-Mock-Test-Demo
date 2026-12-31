import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, handleAuthError } from "@/lib/auth-server";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/db/client";

// Allow Vercel Serverless Function up to 60 seconds (Hobby limit is max available)
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const { metadata, questions, status = "DRAFT" } = body;

    if (!metadata || !metadata.title) {
      return NextResponse.json({ error: "Exam metadata and title are required" }, { status: 400 });
    }

    if (!questions || !Array.isArray(questions) || questions.length === 0) {
      return NextResponse.json({ error: "At least one question is required to create a mock test" }, { status: 400 });
    }

    // Drop options left empty in the review screen, and refuse to publish a
    // question students couldn't answer (fewer than 2 options, or no correct one).
    for (const q of questions) {
      q.options = (q.options || []).filter((o: { text?: string }) => (o?.text || "").trim().length > 0);
    }
    if (status === "PUBLISHED") {
      const broken = questions
        .map((q: { options: { key?: string; isCorrect?: boolean }[]; correctOptionKey?: string; questionText?: string }, i: number) => {
          const hasCorrect = q.options.some((o) => o.isCorrect || (q.correctOptionKey && o.key === q.correctOptionKey));
          return q.options.length < 2 || !hasCorrect || (q.questionText || "").trim().length < 5 ? i + 1 : null;
        })
        .filter((n: number | null): n is number => n !== null);
      if (broken.length > 0) {
        return NextResponse.json(
          { error: `Question${broken.length === 1 ? "" : "s"} ${broken.slice(0, 10).join(", ")}${broken.length > 10 ? "…" : ""} still need fixing before publishing (at least 2 options and a correct answer). You can save as a draft instead.` },
          { status: 400 },
        );
      }
    }

    // Generate unique slug for test
    const baseSlug = metadata.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const slug = `${baseSlug}-${Date.now().toString(36)}`;

    // Generate unique slug for exam
    const examName = metadata.examType || "Law Entrance";
    const examSlug = examName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "law-entrance";

    // 1. Find or create Exam category outside transaction
    let exam = await prisma.exam.findFirst({
      where: {
        OR: [
          { slug: examSlug },
          { name: { equals: examName, mode: "insensitive" } },
        ],
      },
    });

    if (!exam) {
      exam = await prisma.exam.create({
        data: {
          name: examName,
          slug: examSlug,
          description: `${examName} Law Entrance Preparation`,
          isActive: true,
        },
      });
    }

    // 2. Find or create default Subject for this Exam
    let defaultSubject = await prisma.subject.findFirst({
      where: { examId: exam.id },
    });

    if (!defaultSubject) {
      defaultSubject = await prisma.subject.create({
        data: {
          examId: exam.id,
          name: "Law Core",
          slug: "law-core",
          displayOrder: 1,
          isActive: true,
        },
      });
    }

    // 3. Find or create Test
    const existingTest = await prisma.test.findFirst({
      where: {
        examId: exam.id,
        title: { equals: metadata.title, mode: "insensitive" },
      },
      include: {
        _count: { select: { attempts: true, questions: true } },
      },
    });

    let test;
    if (existingTest) {
      if (existingTest._count.questions >= questions.length) {
        await prisma.test.update({
          where: { id: existingTest.id },
          data: {
            status: status === "PUBLISHED" ? "PUBLISHED" : existingTest.status,
            publishedAt: status === "PUBLISHED" && !existingTest.publishedAt ? new Date() : existingTest.publishedAt,
            durationMinutes: Number(metadata.durationMinutes) || existingTest.durationMinutes,
            totalMarks: Number(metadata.totalMarks) || existingTest.totalMarks,
            negativeMarking: Number(metadata.negativeMarks) || existingTest.negativeMarking,
          },
        });
        return NextResponse.json({
          success: true,
          testId: existingTest.id,
          slug: existingTest.slug,
          title: existingTest.title,
          status: existingTest.status,
          questionCount: existingTest._count.questions,
        });
      }

      if (existingTest._count.attempts === 0) {
        await prisma.testQuestion.deleteMany({ where: { testId: existingTest.id } });
      }
      test = existingTest;
    } else {
      test = await prisma.test.create({
        data: {
          examId: exam.id,
          title: metadata.title,
          slug,
          description: `Comprehensive ${examName} Mock Test containing ${questions.length} questions.`,
          instructions: metadata.instructions?.join("\n") || "Standard Computer-Based Test (CBT) examination rules apply.",
          type: "MOCK",
          status: status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
          publishedAt: status === "PUBLISHED" ? new Date() : null,
          durationMinutes: Number(metadata.durationMinutes) || 120,
          totalMarks: Number(metadata.totalMarks) || questions.length,
          negativeMarking: Number(metadata.negativeMarks) || 0,
          createdBy: admin.id,
        },
      });
    }

    // 4. Insert every question in a handful of bulk statements. Creating rows
    // one at a time took ~4 database round trips per question, which pushed a
    // 100-question paper past the serverless time limit.
    const questionRows: { id: string; subjectId: string; currentVersion: number; isActive: boolean }[] = [];
    const versionRows: {
      id: string; questionId: string; version: number; questionText: string; explanation: string;
      questionType: "SINGLE_CHOICE"; difficulty: "MEDIUM"; isActive: boolean; createdBy: string;
    }[] = [];
    const optionRows: { questionVersionId: string; optionKey: string; optionText: string; isCorrect: boolean; displayOrder: number }[] = [];
    const testQuestionRows: {
      testId: string; questionId: string; questionVersionId: string; questionOrder: number; marks: number; negativeMarks: number;
    }[] = [];

    type ImportedOption = { key?: string; text?: string; isCorrect?: boolean };
    type ImportedQuestion = { questionText?: string; explanation?: string; correctOptionKey?: string; subject?: string; options?: ImportedOption[] };

    // File each question under the subject the document gave it, creating any
    // subject the exam doesn't have yet; questions without one use the default.
    const slugify = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const subjectNames = [
      ...new Set(
        (questions as ImportedQuestion[])
          .map((q) => (q.subject || "").trim())
          .filter((n) => n && n.toLowerCase() !== "general" && slugify(n)),
      ),
    ];
    const subjectIdByName = new Map<string, string>();
    if (subjectNames.length > 0) {
      const existingSubjects = await prisma.subject.findMany({ where: { examId: exam.id } });
      const bySlug = new Map(existingSubjects.map((sub) => [sub.slug, sub.id]));
      const byName = new Map(existingSubjects.map((sub) => [sub.name.toLowerCase(), sub.id]));
      const missing = subjectNames.filter((n) => !byName.has(n.toLowerCase()) && !bySlug.has(slugify(n)));
      if (missing.length > 0) {
        await prisma.subject.createMany({
          data: missing.map((name, i) => ({
            examId: exam.id,
            name,
            slug: slugify(name),
            displayOrder: existingSubjects.length + i + 1,
            isActive: true,
          })),
          skipDuplicates: true,
        });
        const created = await prisma.subject.findMany({ where: { examId: exam.id, slug: { in: missing.map(slugify) } } });
        for (const sub of created) bySlug.set(sub.slug, sub.id);
      }
      for (const n of subjectNames) {
        const sid = byName.get(n.toLowerCase()) ?? bySlug.get(slugify(n));
        if (sid) subjectIdByName.set(n.toLowerCase(), sid);
      }
    }

    (questions as ImportedQuestion[]).forEach((q, qIdx) => {
      const questionId = randomUUID();
      const versionId = randomUUID();

      const seenKeys = new Set<string>();
      (q.options || []).forEach((opt, optIdx) => {
        let key = String(opt.key || String.fromCharCode(65 + optIdx)).trim().toUpperCase();
        if (!key || seenKeys.has(key)) {
          key = String.fromCharCode(65 + optIdx);
        }
        seenKeys.add(key);
        optionRows.push({
          questionVersionId: versionId,
          optionKey: key,
          optionText: opt.text || "",
          isCorrect: opt.isCorrect ?? (opt.key === q.correctOptionKey || key === q.correctOptionKey),
          displayOrder: optIdx + 1,
        });
      });

      questionRows.push({
        id: questionId,
        subjectId: subjectIdByName.get((q.subject || "").trim().toLowerCase()) ?? defaultSubject.id,
        currentVersion: 1,
        isActive: true,
      });
      versionRows.push({
        id: versionId,
        questionId,
        version: 1,
        questionText: q.questionText || `Question ${qIdx + 1}`,
        explanation: q.explanation || "",
        questionType: "SINGLE_CHOICE",
        difficulty: "MEDIUM",
        isActive: true,
        createdBy: admin.id,
      });
      testQuestionRows.push({
        testId: test.id,
        questionId,
        questionVersionId: versionId,
        questionOrder: qIdx + 1,
        marks: Number(metadata.positiveMarks) || 1,
        negativeMarks: Number(metadata.negativeMarks) || 0,
      });
    });

    await prisma.$transaction(
      [
        prisma.question.createMany({ data: questionRows }),
        prisma.questionVersion.createMany({ data: versionRows }),
        prisma.questionOption.createMany({ data: optionRows }),
        prisma.testQuestion.createMany({ data: testQuestionRows }),
      ],
    );

    return NextResponse.json({
      success: true,
      testId: test.id,
      slug: test.slug,
      title: test.title,
      status: test.status,
      questionCount: questions.length,
    });
  } catch (error: any) {
    console.error("Transactional test import save failed:", error);
    if (error?.name === "AuthError") {
      return handleAuthError(error);
    }
    return NextResponse.json(
      { error: error?.message || "Failed to save mock test into database" },
      { status: 500 }
    );
  }
}
