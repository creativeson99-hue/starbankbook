// 새로 들어온 별 축하: 아이마다, 기기와 상관없이, 같은 적립은 한 번만 축하한다.
// 기준 시각(users.celebrated_until)은 앱에서 계산하지 않고 DB의 created_at 값을 그대로 복사한다.
// (Postgres는 마이크로초까지 저장하는데 JS Date는 밀리초까지라, 앱에서 옮기면 마지막 적립이 계속 '새것'으로 남는다.)
import { and, asc, eq, gt, isNull, sql } from "drizzle-orm";
import type { AnyDb } from "./ledger";
import * as schema from "./db/schema";

const { users, starTransactions } = schema;

/** 아직 축하하지 않은 적립. 처음 쓰는 아이는 지난 적립을 한꺼번에 축하하지 않도록 지금을 기준으로 삼는다. */
export async function pendingCelebration(db: AnyDb, kidId: string) {
  const [me] = await db.select({ until: users.celebratedUntil }).from(users).where(eq(users.id, kidId));
  if (!me) return [];
  if (!me.until) {
    await db
      .update(users)
      .set({ celebratedUntil: sql`now()` })
      .where(and(eq(users.id, kidId), isNull(users.celebratedUntil)));
    return [];
  }
  return db
    .select({
      id: starTransactions.id,
      amount: starTransactions.amount,
      memo: starTransactions.memo,
    })
    .from(starTransactions)
    .where(
      and(
        eq(starTransactions.kidId, kidId),
        eq(starTransactions.type, "earn"),
        // 비교도 DB 안에서: users.celebrated_until과 created_at 모두 마이크로초 그대로
        gt(starTransactions.createdAt, sql`(select celebrated_until from users where id = ${kidId})`),
      ),
    )
    .orderBy(asc(starTransactions.createdAt), asc(starTransactions.id));
}

/** 축하 화면을 닫으면: 보여 준 마지막 적립의 created_at까지 본 것으로 기록한다(뒤로 가지 않음). */
export async function markCelebrated(db: AnyDb, kidId: string, lastTxId: string) {
  await db
    .update(users)
    .set({
      celebratedUntil: sql`greatest(
        coalesce(${users.celebratedUntil}, '-infinity'::timestamptz),
        (select created_at from star_transactions where id = ${lastTxId} and kid_id = ${kidId})
      )`,
    })
    .where(eq(users.id, kidId));
}
