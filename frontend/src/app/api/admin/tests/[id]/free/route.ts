import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, handleAuthError } from "@/lib/auth-server";
import { prisma } from "@/lib/db/client";
import { CLEAR_FREE_TEST_ACTION, SET_FREE_TEST_ACTION, getFreeTest } from "@/lib/free-test";

/** GET /api/admin/tests/:id/free — whether this test is the free test, and how it was chosen. */
export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const free = await getFreeTest();
    return NextResponse.json({ isFree: free.testId === id, freeTestId: free.testId, source: free.source });
  } catch (error) {
    return handleAuthError(error);
  }
}

/**
 * PUT /api/admin/tests/:id/free  { free: boolean }
 * free: true makes this the one free test (replacing any other); false leaves no free test.
 */
export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    if (typeof body.free !== "boolean") {
      return NextResponse.json({ error: "Send { free: true } or { free: false }." }, { status: 400 });
    }

    const test = await prisma.test.findUnique({ where: { id }, select: { id: true, title: true, status: true } });
    if (!test) return NextResponse.json({ error: "Test not found" }, { status: 404 });
    if (body.free && test.status !== "PUBLISHED") {
      return NextResponse.json({ error: "Publish the test first, then make it free." }, { status: 400 });
    }

    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: body.free ? SET_FREE_TEST_ACTION : CLEAR_FREE_TEST_ACTION,
        entityType: "Test",
        entityId: id,
        metadata: { title: test.title },
      },
    });

    const free = await getFreeTest();
    return NextResponse.json({ isFree: free.testId === id, freeTestId: free.testId, source: free.source });
  } catch (error) {
    return handleAuthError(error);
  }
}
