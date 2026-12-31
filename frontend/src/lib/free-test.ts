import prisma from "@/lib/db/client";

/**
 * One published test can be taken free by any signed-in student, without a plan.
 *
 * The admin's choice is stored as an audit-log entry (no extra database column
 * is needed): the latest ADMIN_SET_FREE_TEST / ADMIN_CLEAR_FREE_TEST entry
 * wins. Until an admin chooses, the earliest published full mock is free.
 */
export const SET_FREE_TEST_ACTION = "ADMIN_SET_FREE_TEST";
export const CLEAR_FREE_TEST_ACTION = "ADMIN_CLEAR_FREE_TEST";

export type FreeTestSource = "chosen" | "automatic" | "none";

export async function getFreeTest(): Promise<{ testId: string | null; source: FreeTestSource }> {
  const choice = await prisma.auditLog.findFirst({
    where: { action: { in: [SET_FREE_TEST_ACTION, CLEAR_FREE_TEST_ACTION] }, entityType: "Test" },
    orderBy: { createdAt: "desc" },
    select: { action: true, entityId: true },
  });

  if (choice?.action === CLEAR_FREE_TEST_ACTION) return { testId: null, source: "none" };

  if (choice?.action === SET_FREE_TEST_ACTION && choice.entityId) {
    const test = await prisma.test.findFirst({
      where: { id: choice.entityId, status: "PUBLISHED" },
      select: { id: true },
    });
    // A chosen test that is unpublished or archived gives no free test until it is published again.
    return { testId: test?.id ?? null, source: "chosen" };
  }

  const first = await prisma.test.findFirst({
    where: { status: "PUBLISHED", type: "MOCK" },
    orderBy: [{ publishedAt: "asc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  return { testId: first?.id ?? null, source: first ? "automatic" : "none" };
}

export async function getFreeTestId(): Promise<string | null> {
  return (await getFreeTest()).testId;
}
