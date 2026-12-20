import "server-only";
import { and, asc, count, desc, eq, gt, inArray, or, sql } from "drizzle-orm";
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

const { starTransactions } = schema;

/** 부모 화면: 우리 가족의 승인 대기 신청 (오래된 것부터) */
export async function getPendingEarns(familyId: string) {
  return db()
    .select({
      id: earnRequests.id,
      kidId: earnRequests.kidId,
      kidName: users.nickname,
      title: earnRequests.titleSnapshot,
      stars: earnRequests.starsSnapshot,
      memo: earnRequests.memo,
      createdAt: earnRequests.createdAt,
    })
    .from(earnRequests)
    .innerJoin(users, eq(users.id, earnRequests.kidId))
    .where(and(eq(users.familyId, familyId), eq(earnRequests.status, "pending")))
    .orderBy(asc(earnRequests.createdAt));
}

/** 아이 화면: 대기 중 신청 + 최근 7일 거절 */
export async function getMyEarnRequests(kidId: string) {
  return db()
    .select()
    .from(earnRequests)
    .where(
      and(
        eq(earnRequests.kidId, kidId),
        or(
          eq(earnRequests.status, "pending"),
          and(eq(earnRequests.status, "rejected"), gt(earnRequests.decidedAt, sql`now() - interval '7 days'`)),
        ),
      ),
    )
    .orderBy(desc(earnRequests.createdAt));
}

export async function getTransactions(kidId: string, limit = 100) {
  return db()
    .select()
    .from(starTransactions)
    .where(eq(starTransactions.kidId, kidId))
    .orderBy(desc(starTransactions.createdAt))
    .limit(limit);
}

/** 축하할 적립: since 이후에 들어온 earn 거래 */
export async function getEarnsSince(kidId: string, since: Date) {
  return db()
    .select({ amount: starTransactions.amount, memo: starTransactions.memo, createdAt: starTransactions.createdAt })
    .from(starTransactions)
    .where(
      and(eq(starTransactions.kidId, kidId), eq(starTransactions.type, "earn"), gt(starTransactions.createdAt, since)),
    )
    .orderBy(asc(starTransactions.createdAt));
}

export async function getKid(kidId: string, familyId: string) {
  const [kid] = await db()
    .select({ id: users.id, nickname: users.nickname, balance: users.balance })
    .from(users)
    .where(and(eq(users.id, kidId), eq(users.familyId, familyId), eq(users.role, "kid")));
  return kid ?? null;
}
