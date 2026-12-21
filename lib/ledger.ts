// 별 통장 원장. 잔액을 바꾸는 모든 일은 여기 함수만 거친다.
// 각 함수는 잔액 갱신과 거래 기록을 한 트랜잭션으로 묶는다.
// DB 인스턴스를 인자로 받아 테스트(PGlite)에서도 같은 코드를 돌릴 수 있다.
import { and, count, eq, isNull, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./db/schema";

const { users, earnRequests, starTransactions, rewardRules, products, orders } = schema;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyDb = PgDatabase<PgQueryResultHKT, typeof schema, any>;

export class LedgerError extends Error {}

type Actor = { uid: string; fid: string };

/** 아이가 우리 가족인지 확인하고 돌려준다. */
async function kidInFamily(db: AnyDb, kidId: string, familyId: string) {
  const [kid] = await db
    .select({ id: users.id, nickname: users.nickname })
    .from(users)
    .where(and(eq(users.id, kidId), eq(users.familyId, familyId), eq(users.role, "kid")));
  if (!kid) throw new LedgerError("아이를 찾지 못했어요.");
  return kid;
}

/** 잔액을 amount만큼 바꾸고 원장에 한 줄 남긴다. 반드시 트랜잭션 안에서 부른다. */
async function post(
  tx: AnyDb,
  p: {
    kidId: string;
    type: "earn" | "spend" | "refund" | "adjust";
    amount: number;
    memo: string;
    createdBy: string;
    earnRequestId?: string;
    orderId?: string;
  },
) {
  // balance >= 0 조건을 WHERE에 넣어 동시 요청에도 음수가 되지 않게 한다(DB CHECK 제약이 2차 방어).
  const [row] = await tx
    .update(users)
    .set({ balance: sql`${users.balance} + ${p.amount}` })
    .where(and(eq(users.id, p.kidId), sql`${users.balance} + ${p.amount} >= 0`))
    .returning({ balance: users.balance });
  if (!row) throw new LedgerError("별이 모자라요.");
  const [txRow] = await tx
    .insert(starTransactions)
    .values({
      kidId: p.kidId,
      type: p.type,
      amount: p.amount,
      balanceAfter: row.balance,
      memo: p.memo,
      createdBy: p.createdBy,
      earnRequestId: p.earnRequestId,
      orderId: p.orderId,
    })
    .returning();
  return txRow;
}

/* ---------- 아이 ---------- */

export async function requestEarn(db: AnyDb, kid: Actor, ruleId: string, memo: string) {
  const [rule] = await db
    .select()
    .from(rewardRules)
    .where(and(eq(rewardRules.id, ruleId), eq(rewardRules.familyId, kid.fid), eq(rewardRules.isActive, true)));
  if (!rule) throw new LedgerError("이 규칙은 지금 쓸 수 없어요.");
  const [req] = await db
    .insert(earnRequests)
    .values({
      kidId: kid.uid,
      ruleId: rule.id,
      titleSnapshot: rule.title,
      starsSnapshot: rule.stars,
      memo: memo || null,
    })
    .returning();
  return req;
}

/** 승인 대기 중인 자기 신청만 지울 수 있다. 아직 원장에 연결되지 않았으므로 지워도 기록이 깨지지 않는다. */
export async function cancelEarn(db: AnyDb, kid: Actor, requestId: string) {
  const gone = await db
    .delete(earnRequests)
    .where(and(eq(earnRequests.id, requestId), eq(earnRequests.kidId, kid.uid), eq(earnRequests.status, "pending")))
    .returning({ id: earnRequests.id });
  if (!gone.length) throw new LedgerError("이미 처리된 신청이에요.");
}

/* ---------- 부모 ---------- */

/** 신청 승인: 상태를 pending → approved로 바꾼 쪽만 별을 넣는다(두 번 눌러도 한 번만 적립). */
export async function approveEarn(db: AnyDb, admin: Actor, requestId: string) {
  return db.transaction(async (tx) => {
    const [req] = await tx
      .update(earnRequests)
      .set({ status: "approved", decidedBy: admin.uid, decidedAt: sql`now()` })
      .where(
        and(
          eq(earnRequests.id, requestId),
          eq(earnRequests.status, "pending"),
          sql`${earnRequests.kidId} in (select id from users where family_id = ${admin.fid})`,
        ),
      )
      .returning();
    if (!req) throw new LedgerError("이미 처리됐거나 없는 신청이에요.");
    return post(tx as unknown as AnyDb, {
      kidId: req.kidId,
      type: "earn",
      amount: req.starsSnapshot,
      memo: req.titleSnapshot,
      createdBy: admin.uid,
      earnRequestId: req.id,
    });
  });
}

export async function rejectEarn(db: AnyDb, admin: Actor, requestId: string, reason: string) {
  const r = reason.trim();
  if (!r) throw new LedgerError("거절 사유를 적어 주세요.");
  if (r.length > 50) throw new LedgerError("사유는 50자까지예요.");
  const [req] = await db
    .update(earnRequests)
    .set({ status: "rejected", rejectReason: r, decidedBy: admin.uid, decidedAt: sql`now()` })
    .where(
      and(
        eq(earnRequests.id, requestId),
        eq(earnRequests.status, "pending"),
        sql`${earnRequests.kidId} in (select id from users where family_id = ${admin.fid})`,
      ),
    )
    .returning({ id: earnRequests.id });
  if (!req) throw new LedgerError("이미 처리됐거나 없는 신청이에요.");
}

/** 부모가 신청 없이 바로 적립. 규칙을 고르거나 이름·개수를 직접 쓴다. */
export async function directEarn(
  db: AnyDb,
  admin: Actor,
  kidId: string,
  input: { ruleId?: string; title?: string; stars?: number },
) {
  await kidInFamily(db, kidId, admin.fid);
  let title = input.title?.trim() ?? "";
  let stars = input.stars ?? 0;
  if (input.ruleId) {
    const [rule] = await db
      .select()
      .from(rewardRules)
      .where(and(eq(rewardRules.id, input.ruleId), eq(rewardRules.familyId, admin.fid)));
    if (!rule) throw new LedgerError("규칙을 찾지 못했어요.");
    title = rule.title;
    stars = rule.stars;
  }
  if (!title) throw new LedgerError("무엇을 해서 주는 별인지 적어 주세요.");
  if (!Number.isInteger(stars) || stars < 1 || stars > 1000) throw new LedgerError("별 개수는 1~1000 사이예요.");
  return db.transaction((tx) =>
    post(tx as unknown as AnyDb, { kidId, type: "earn", amount: stars, memo: title, createdBy: admin.uid }),
  );
}

/** 잘못 준 별 바로잡기. amount는 +/− 모두 가능하지만 잔액이 0 아래로 내려갈 수 없다. */
export async function adjust(db: AnyDb, admin: Actor, kidId: string, amount: number, memo: string) {
  await kidInFamily(db, kidId, admin.fid);
  const m = memo.trim();
  if (!m) throw new LedgerError("왜 조정하는지 적어 주세요.");
  if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > 10000)
    throw new LedgerError("조정할 별 개수를 확인해 주세요.");
  return db.transaction(async (tx) => {
    try {
      return await post(tx as unknown as AnyDb, { kidId, type: "adjust", amount, memo: m, createdBy: admin.uid });
    } catch (e) {
      if (e instanceof LedgerError) throw new LedgerError("가진 별보다 많이 뺄 수 없어요.");
      throw e;
    }
  });
}


/* ---------- 상점 ---------- */

/**
 * 구매: 재고 차감 → 주문 생성(이름·가격 snapshot) → 별 차감을 한 트랜잭션으로.
 * 별이 모자라거나 품절이면 전부 되돌린다.
 */
export async function purchase(db: AnyDb, kid: Actor, productId: string) {
  return db.transaction(async (tx) => {
    const t = tx as unknown as AnyDb;
    const [product] = await t
      .select()
      .from(products)
      .where(
        and(
          eq(products.id, productId),
          eq(products.familyId, kid.fid),
          eq(products.isActive, true),
          isNull(products.deletedAt),
        ),
      );
    if (!product) throw new LedgerError("이 상품은 지금 살 수 없어요.");
    if (product.stock !== null) {
      const [left] = await t
        .update(products)
        .set({ stock: sql`${products.stock} - 1` })
        .where(and(eq(products.id, product.id), sql`${products.stock} > 0`))
        .returning({ stock: products.stock });
      if (!left) throw new LedgerError("품절이에요.");
    }
    const [order] = await t
      .insert(orders)
      .values({ kidId: kid.uid, productId: product.id, nameSnapshot: product.name, priceSnapshot: product.price })
      .returning();
    await post(t, {
      kidId: kid.uid,
      type: "spend",
      amount: -product.price,
      memo: product.name,
      createdBy: kid.uid,
      orderId: order.id,
    });
    return order;
  });
}

const orderInFamily = (fid: string) => sql`${orders.kidId} in (select id from users where family_id = ${fid})`;

/** 부모가 실물을 건넸다. 별은 이미 빠졌으므로 상태만 바꾼다. */
export async function deliverOrder(db: AnyDb, admin: Actor, orderId: string) {
  const [o] = await db
    .update(orders)
    .set({ status: "delivered", decidedBy: admin.uid, decidedAt: sql`now()` })
    .where(and(eq(orders.id, orderId), eq(orders.status, "preparing"), orderInFamily(admin.fid)))
    .returning({ id: orders.id });
  if (!o) throw new LedgerError("이미 처리됐거나 없는 주문이에요.");
}

/** 주문 거절: 별을 돌려주고(refund) 재고도 되돌린다. preparing → rejected로 바꾼 쪽만 환불한다. */
export async function rejectOrder(db: AnyDb, admin: Actor, orderId: string) {
  return db.transaction(async (tx) => {
    const t = tx as unknown as AnyDb;
    const [o] = await t
      .update(orders)
      .set({ status: "rejected", decidedBy: admin.uid, decidedAt: sql`now()` })
      .where(and(eq(orders.id, orderId), eq(orders.status, "preparing"), orderInFamily(admin.fid)))
      .returning();
    if (!o) throw new LedgerError("이미 처리됐거나 없는 주문이에요.");
    await t
      .update(products)
      .set({ stock: sql`${products.stock} + 1` })
      .where(and(eq(products.id, o.productId), sql`${products.stock} is not null`));
    return post(t, {
      kidId: o.kidId,
      type: "refund",
      amount: o.priceSnapshot,
      memo: `${o.nameSnapshot} 환불`,
      createdBy: admin.uid,
      orderId: o.id,
    });
  });
}

/**
 * 아이가 선물 준비 중인 주문을 취소: 별과 재고를 돌려준다.
 * 상태는 rejected, 처리한 사람(decided_by)은 아이 자신 → 부모가 거절한 것과 구분된다.
 * preparing일 때만 되므로 부모가 이미 전달 완료·거절했으면 취소되지 않는다.
 */
export async function cancelOrder(db: AnyDb, kid: Actor, orderId: string) {
  return db.transaction(async (tx) => {
    const t = tx as unknown as AnyDb;
    const [o] = await t
      .update(orders)
      .set({ status: "rejected", decidedBy: kid.uid, decidedAt: sql`now()` })
      .where(and(eq(orders.id, orderId), eq(orders.kidId, kid.uid), eq(orders.status, "preparing")))
      .returning();
    if (!o) throw new LedgerError("이미 엄마·아빠가 처리한 주문이라 취소할 수 없어요.");
    await t
      .update(products)
      .set({ stock: sql`${products.stock} + 1` })
      .where(and(eq(products.id, o.productId), sql`${products.stock} is not null`));
    return post(t, {
      kidId: kid.uid,
      type: "refund",
      amount: o.priceSnapshot,
      memo: `${o.nameSnapshot} 취소`,
      createdBy: kid.uid,
      orderId: o.id,
    });
  });
}

/**
 * 상품 삭제. 주문된 적이 없으면 행을 지우고,
 * 주문 기록이 있으면 기록이 가리키는 상품을 지킬 수 있도록 삭제 시점만 남겨 숨긴다.
 */
export async function removeProduct(db: AnyDb, admin: Actor, productId: string) {
  return db.transaction(async (tx) => {
    const t = tx as unknown as AnyDb;
    const [p] = await t
      .select({ id: products.id, name: products.name })
      .from(products)
      .where(and(eq(products.id, productId), eq(products.familyId, admin.fid), isNull(products.deletedAt)));
    if (!p) throw new LedgerError("상품을 찾지 못했어요.");
    const [{ n }] = await t.select({ n: count() }).from(orders).where(eq(orders.productId, p.id));
    if (n === 0) await t.delete(products).where(eq(products.id, p.id));
    else await t.update(products).set({ deletedAt: sql`now()`, isActive: false }).where(eq(products.id, p.id));
    return { name: p.name, hardDeleted: n === 0 };
  });
}
