import "server-only";
import { and, asc, count, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";

const { users, earnRequests, orders } = schema;

export async function getFamilyMembers(familyId: string) {
  return db()
    .select({
      id: users.id,
      nickname: users.nickname,
      role: users.role,
      balance: users.balance,
      lockedUntil: users.lockedUntil,
    })
    .from(users)
    .where(eq(users.familyId, familyId))
    .orderBy(asc(users.role), asc(users.createdAt));
}

export async function getBalance(userId: string) {
  const [row] = await db().select({ balance: users.balance }).from(users).where(eq(users.id, userId));
  return row?.balance ?? 0;
}

/** 관리자 홈의 '처리할 일' 건수 */
export async function getTodoCounts(familyId: string) {
  const kidIds = db()
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.familyId, familyId), eq(users.role, "kid")));
  const [[earn], [order]] = await Promise.all([
    db()
      .select({ n: count() })
      .from(earnRequests)
      .where(and(inArray(earnRequests.kidId, kidIds), eq(earnRequests.status, "pending"))),
    db()
      .select({ n: count() })
      .from(orders)
      .where(and(inArray(orders.kidId, kidIds), eq(orders.status, "preparing"))),
  ]);
  return { pendingEarns: earn.n, preparingOrders: order.n };
}
