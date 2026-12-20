import "server-only";
import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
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

const { rewardRules, products } = schema;

export async function getRules(familyId: string, activeOnly = false) {
  return db()
    .select()
    .from(rewardRules)
    .where(activeOnly ? and(eq(rewardRules.familyId, familyId), eq(rewardRules.isActive, true)) : eq(rewardRules.familyId, familyId))
    .orderBy(desc(rewardRules.isActive), asc(rewardRules.place), asc(rewardRules.stars), asc(rewardRules.createdAt));
}

export async function getProducts(familyId: string, activeOnly = false) {
  return db()
    .select()
    .from(products)
    .where(activeOnly ? and(eq(products.familyId, familyId), eq(products.isActive, true)) : eq(products.familyId, familyId))
    .orderBy(desc(products.isActive), asc(products.price), asc(products.createdAt));
}
