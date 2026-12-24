// 로그인·가입 코드 시도 제한: npm test
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../lib/db/schema";
import type { AnyDb } from "../lib/ledger";
import { clearAttempts, loginKey, pruneAttempts, takeAttempt } from "../lib/auth/attempts";

const client = new PGlite();
const db = drizzle({ client, schema }) as unknown as AnyDb;

before(async () => {
  for (const f of fs.readdirSync("drizzle").filter((n) => n.endsWith(".sql")).sort())
    for (const s of fs.readFileSync(`drizzle/${f}`, "utf8").split("--> statement-breakpoint")) await client.exec(s);
});

test("5번까지 확인하고 그 뒤에는 막는다", async () => {
  const k = loginKey("a");
  for (let i = 1; i <= 5; i++) assert.deepEqual(await takeAttempt(db, k, 5), { allowed: true, count: i, last: i === 5 });
  assert.deepEqual(await takeAttempt(db, k, 5), { allowed: false, minutesLeft: 10 });
});

test("동시에 50번 보내도 5번만 허용된다", async () => {
  const r = await Promise.all(Array.from({ length: 50 }, () => takeAttempt(db, loginKey("b"), 5)));
  assert.equal(r.filter((x) => x.allowed).length, 5);
});

test("잠긴 동안 더 시도해도 잠금이 길어지지 않고, 끝나면 1번부터 다시 센다", async () => {
  const k = loginKey("c");
  for (let i = 0; i < 5; i++) await takeAttempt(db, k, 5);
  await client.query("update auth_attempts set locked_until = now() + interval '3 minutes' where key = $1", [k]);
  assert.deepEqual(await takeAttempt(db, k, 5), { allowed: false, minutesLeft: 3 });
  assert.deepEqual(await takeAttempt(db, k, 5), { allowed: false, minutesLeft: 3 });
  await client.query("update auth_attempts set locked_until = now() - interval '1 second' where key = $1", [k]);
  assert.deepEqual(await takeAttempt(db, k, 5), { allowed: true, count: 1, last: false });
  assert.deepEqual(await takeAttempt(db, k, 5), { allowed: true, count: 2, last: false });
});

test("지우면 바로 풀리고, 다른 닉네임에는 영향이 없다", async () => {
  await clearAttempts(db, loginKey("a"));
  assert.deepEqual(await takeAttempt(db, loginKey("a"), 5), { allowed: true, count: 1, last: false });
  assert.equal((await takeAttempt(db, loginKey("b"), 5)).allowed, false);
});

test("하루 지난 기록만 정리한다", async () => {
  await client.query("update auth_attempts set updated_at = now() - interval '25 hours' where key = $1", [loginKey("c")]);
  await pruneAttempts(db);
  const { rows } = await client.query<{ key: string }>("select key from auth_attempts order by key");
  assert.deepEqual(rows.map((r) => r.key), ["login:a", "login:b"]);
});
