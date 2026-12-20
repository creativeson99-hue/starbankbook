// 축하 화면은 같은 적립에 대해 한 번만: npm test
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import * as schema from "../lib/db/schema";
import type { AnyDb } from "../lib/ledger";
import { markCelebrated, pendingCelebration } from "../lib/celebrate";

const client = new PGlite();
const db = drizzle({ client, schema }) as unknown as AnyDb;
let kid = "", mom = "";

// 운영 Postgres처럼 마이크로초까지 있는 시각으로 적립을 넣는다.
const earn = async (at: string, amount = 10) =>
  (
    await db
      .insert(schema.starTransactions)
      .values({ kidId: kid, type: "earn", amount, balanceAfter: 0, memo: "시험", createdBy: mom, createdAt: new Date(0) })
      .returning()
  ).map(async (t) => {
    await client.query("update star_transactions set created_at = $1::timestamptz where id = $2", [at, t.id]);
    return t;
  })[0];

before(async () => {
  for (const f of fs.readdirSync("drizzle").filter((n) => n.endsWith(".sql")).sort())
    for (const s of fs.readFileSync(`drizzle/${f}`, "utf8").split("--> statement-breakpoint")) await client.exec(s);
  const [fam] = await db.insert(schema.families).values({ name: "A" }).returning();
  const mk = (nickname: string, role: "admin" | "kid") =>
    db.insert(schema.users).values({ familyId: fam.id, nickname, nicknameKey: nickname, pinHash: "x", role }).returning();
  mom = (await mk("mom", "admin"))[0].id;
  kid = (await mk("kid", "kid"))[0].id;
});

test("처음에는 지난 적립을 축하하지 않고 기준만 잡는다", async () => {
  await earn("2026-01-01 10:00:00.000001+00");
  assert.deepEqual(await pendingCelebration(db, kid), []);
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, kid));
  assert.ok(u.celebratedUntil);
});

test("새 적립은 한 번 보이고, 닫은 뒤에는 다시 보이지 않는다 (마이크로초 시각)", async () => {
  await client.query("update users set celebrated_until = '2026-06-01 00:00:00+00' where id = $1", [kid]);
  await earn("2026-06-02 09:00:00.111111+00", 20);
  await earn("2026-06-02 09:00:00.111999+00", 30); // 같은 밀리초 안의 두 번째 적립
  const first = await pendingCelebration(db, kid);
  assert.deepEqual(first.map((x) => x.amount), [20, 30]);
  await markCelebrated(db, kid, first.at(-1)!.id);
  assert.deepEqual(await pendingCelebration(db, kid), []);
  assert.deepEqual(await pendingCelebration(db, kid), []);
});

test("다음에 들어온 적립만 새로 축하한다", async () => {
  await earn("2026-06-03 12:00:00.500000+00", 5);
  const next = await pendingCelebration(db, kid);
  assert.deepEqual(next.map((x) => x.amount), [5]);
  await markCelebrated(db, kid, next[0].id);
  assert.deepEqual(await pendingCelebration(db, kid), []);
});

test("예전 거래 id로 기록해도 기준이 뒤로 가지 않는다", async () => {
  const [old] = await db.select().from(schema.starTransactions).where(eq(schema.starTransactions.amount, 20));
  await markCelebrated(db, kid, old.id);
  assert.deepEqual(await pendingCelebration(db, kid), []);
});
