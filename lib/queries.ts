import "server-only";
import { and, asc, count, desc, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";

const { users, earnRequests, orders, authAttempts } = schema;

export async function getFamilyMembers(familyId: string) {
  return db()
    .select({
      id: users.id,
      nickname: users.nickname,
      role: users.role,
      balance: users.balance,
      lockedUntil: authAttempts.lockedUntil,
    })
    .from(users)
    .leftJoin(authAttempts, eq(authAttempts.key, sql`${"login:"} || ${users.nicknameKey}`))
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
    .where(
      and(
        eq(products.familyId, familyId),
        isNull(products.deletedAt),
        activeOnly ? eq(products.isActive, true) : undefined,
      ),
    )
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

export async function getKid(kidId: string, familyId: string) {
  const [kid] = await db()
    .select({ id: users.id, nickname: users.nickname, balance: users.balance })
    .from(users)
    .where(and(eq(users.id, kidId), eq(users.familyId, familyId), eq(users.role, "kid")));
  return kid ?? null;
}

/** 부모 화면: 우리 가족 주문. status를 주면 그 상태만 */
export async function getFamilyOrders(familyId: string, status?: "preparing" | "delivered" | "rejected", limit = 50) {
  return db()
    .select({
      id: orders.id,
      kidName: users.nickname,
      name: orders.nameSnapshot,
      price: orders.priceSnapshot,
      status: orders.status,
      productIcon: products.icon,
      createdAt: orders.createdAt,
      decidedAt: orders.decidedAt,
      // 처리한 사람이 아이 자신이면 아이가 취소한 주문
      byKid: sql<boolean>`${orders.decidedBy} = ${orders.kidId}`,
    })
    .from(orders)
    .innerJoin(users, eq(users.id, orders.kidId))
    .innerJoin(products, eq(products.id, orders.productId))
    .where(status ? and(eq(users.familyId, familyId), eq(orders.status, status)) : eq(users.familyId, familyId))
    .orderBy(status === "preparing" ? asc(orders.createdAt) : desc(orders.createdAt))
    .limit(limit);
}

/** 아이 화면: 선물 준비 중 + 최근 7일 안에 처리된 주문 */
export async function getMyOrders(kidId: string) {
  return db()
    .select({
      id: orders.id,
      name: orders.nameSnapshot,
      price: orders.priceSnapshot,
      status: orders.status,
      productIcon: products.icon,
      createdAt: orders.createdAt,
      byKid: sql<boolean>`${orders.decidedBy} = ${orders.kidId}`,
    })
    .from(orders)
    .innerJoin(products, eq(products.id, orders.productId))
    .where(
      and(
        eq(orders.kidId, kidId),
        or(eq(orders.status, "preparing"), gt(orders.decidedAt, sql`now() - interval '7 days'`)),
      ),
    )
    .orderBy(desc(orders.createdAt));
}
