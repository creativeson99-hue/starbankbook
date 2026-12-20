// 원장 로직을 실제 Postgres 엔진(PGlite)에서 돌려 본다: npm test
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import * as schema from "../lib/db/schema";
import * as ledger from "../lib/ledger";

const client = new PGlite();
const db = drizzle({ client, schema }) as unknown as ledger.AnyDb;
let fam = "", fam2 = "", admin = "", kid = "", otherKid = "", rule = "";
const A = () => ({ uid: admin, fid: fam });
const K = () => ({ uid: kid, fid: fam });
const balance = async (id: string) =>
  (await db.select({ b: schema.users.balance }).from(schema.users).where(eq(schema.users.id, id)))[0].b;

before(async () => {
  for (const dir of ["drizzle"]) {
    for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".sql")).sort())
      for (const s of fs.readFileSync(`${dir}/${f}`, "utf8").split("--> statement-breakpoint")) await client.exec(s);
  }
  const [f1] = await db.insert(schema.families).values({ name: "A" }).returning();
  const [f2] = await db.insert(schema.families).values({ name: "B" }).returning();
  fam = f1.id; fam2 = f2.id;
  const mk = (familyId: string, nickname: string, role: "admin" | "kid") =>
    db.insert(schema.users).values({ familyId, nickname, nicknameKey: nickname, pinHash: "x", role }).returning();
  admin = (await mk(fam, "mom", "admin"))[0].id;
  kid = (await mk(fam, "minji", "kid"))[0].id;
  otherKid = (await mk(fam2, "other", "kid"))[0].id;
  rule = (await db.insert(schema.rewardRules).values({ familyId: fam, title: "영어 100점", place: "academy", stars: 30 }).returning())[0].id;
});

test("신청 → 승인하면 별이 들어오고 원장에 남는다", async () => {
  const req = await ledger.requestEarn(db, K(), rule, "단어 20개");
  const t = await ledger.approveEarn(db, A(), req.id);
  assert.equal(t.amount, 30);
  assert.equal(t.balanceAfter, 30);
  assert.equal(await balance(kid), 30);
});

test("같은 신청을 두 번 승인해도 한 번만 적립된다", async () => {
  const req = await ledger.requestEarn(db, K(), rule, "");
  await ledger.approveEarn(db, A(), req.id);
  await assert.rejects(ledger.approveEarn(db, A(), req.id), ledger.LedgerError);
  assert.equal(await balance(kid), 60);
});

test("거절은 사유가 필요하고 별은 그대로다", async () => {
  const req = await ledger.requestEarn(db, K(), rule, "");
  await assert.rejects(ledger.rejectEarn(db, A(), req.id, "  "), /사유/);
  await ledger.rejectEarn(db, A(), req.id, "시험지를 보여주세요");
  await assert.rejects(ledger.approveEarn(db, A(), req.id), ledger.LedgerError);
  assert.equal(await balance(kid), 60);
});

test("아이는 대기 중인 자기 신청만 취소한다", async () => {
  const req = await ledger.requestEarn(db, K(), rule, "");
  await assert.rejects(ledger.cancelEarn(db, { uid: otherKid, fid: fam2 }, req.id), ledger.LedgerError);
  await ledger.cancelEarn(db, K(), req.id);
  await assert.rejects(ledger.approveEarn(db, A(), req.id), ledger.LedgerError);
});

test("같은 규칙으로 여러 번 신청할 수 있다", async () => {
  const a = await ledger.requestEarn(db, K(), rule, "");
  const b = await ledger.requestEarn(db, K(), rule, "");
  assert.notEqual(a.id, b.id);
  await ledger.cancelEarn(db, K(), a.id);
  await ledger.cancelEarn(db, K(), b.id);
});

test("다른 가족의 신청·아이는 건드릴 수 없다", async () => {
  const req = await ledger.requestEarn(db, K(), rule, "");
  await assert.rejects(ledger.approveEarn(db, { uid: admin, fid: fam2 }, req.id), ledger.LedgerError);
  await assert.rejects(ledger.directEarn(db, A(), otherKid, { title: "x", stars: 5 }), /찾지 못/);
  await assert.rejects(ledger.requestEarn(db, { uid: otherKid, fid: fam2 }, rule, ""), ledger.LedgerError);
  await ledger.cancelEarn(db, K(), req.id);
});

test("바로 적립과 조정, 잔액은 0 아래로 내려가지 않는다", async () => {
  await ledger.directEarn(db, A(), kid, { ruleId: rule });
  await ledger.directEarn(db, A(), kid, { title: "방 청소", stars: 5 });
  assert.equal(await balance(kid), 95);
  await assert.rejects(ledger.adjust(db, A(), kid, -96, "실수"), /많이 뺄 수 없/);
  const t = await ledger.adjust(db, A(), kid, -15, "중복 적립 취소");
  assert.equal(t.balanceAfter, 80);
  await assert.rejects(ledger.adjust(db, A(), kid, -5, " "), /적어/);
});

test("원장 합계와 잔액이 일치한다", async () => {
  const rows = await db.select().from(schema.starTransactions).where(eq(schema.starTransactions.kidId, kid));
  assert.equal(rows.reduce((s, r) => s + r.amount, 0), await balance(kid));
});

test("구매하면 별이 바로 빠지고 주문은 선물 준비 중이 된다", async () => {
  const [p] = await db.insert(schema.products).values({ familyId: fam, name: "연필 세트", price: 30, stock: 2 }).returning();
  const before = await balance(kid);
  const o = await ledger.purchase(db, K(), p.id);
  assert.equal(o.status, "preparing");
  assert.equal(o.priceSnapshot, 30);
  assert.equal(await balance(kid), before - 30);
  const [left] = await db.select().from(schema.products).where(eq(schema.products.id, p.id));
  assert.equal(left.stock, 1);
});

test("별이 모자라면 아무것도 바뀌지 않는다 (재고·주문 포함)", async () => {
  const [p] = await db.insert(schema.products).values({ familyId: fam, name: "자전거", price: 99999, stock: 1 }).returning();
  const before = await balance(kid);
  await assert.rejects(ledger.purchase(db, K(), p.id), /모자라/);
  assert.equal(await balance(kid), before);
  const [same] = await db.select().from(schema.products).where(eq(schema.products.id, p.id));
  assert.equal(same.stock, 1);
  const os = await db.select().from(schema.orders).where(eq(schema.orders.productId, p.id));
  assert.equal(os.length, 0);
});

test("품절·판매 중지·다른 가족 상품은 살 수 없다", async () => {
  const [sold] = await db.insert(schema.products).values({ familyId: fam, name: "스티커", price: 1, stock: 0 }).returning();
  const [off] = await db.insert(schema.products).values({ familyId: fam, name: "중지", price: 1, isActive: false }).returning();
  const [other] = await db.insert(schema.products).values({ familyId: fam2, name: "남의 것", price: 1 }).returning();
  await assert.rejects(ledger.purchase(db, K(), sold.id), /품절/);
  await assert.rejects(ledger.purchase(db, K(), off.id), /살 수 없/);
  await assert.rejects(ledger.purchase(db, K(), other.id), /살 수 없/);
});

test("전달 완료는 별을 건드리지 않고 한 번만 된다", async () => {
  const [p] = await db.insert(schema.products).values({ familyId: fam, name: "아이스크림", price: 10 }).returning();
  const o = await ledger.purchase(db, K(), p.id);
  const before = await balance(kid);
  await assert.rejects(ledger.deliverOrder(db, { uid: admin, fid: fam2 }, o.id), ledger.LedgerError);
  await ledger.deliverOrder(db, A(), o.id);
  await assert.rejects(ledger.deliverOrder(db, A(), o.id), ledger.LedgerError);
  await assert.rejects(ledger.rejectOrder(db, A(), o.id), ledger.LedgerError);
  assert.equal(await balance(kid), before);
});

test("거절하면 별과 재고가 돌아오고, 두 번 환불되지 않는다", async () => {
  const [p] = await db.insert(schema.products).values({ familyId: fam, name: "책", price: 20, stock: 1 }).returning();
  const before = await balance(kid);
  const o = await ledger.purchase(db, K(), p.id);
  // 판매 중 가격이 바뀌어도 환불은 산 가격으로
  await db.update(schema.products).set({ price: 50 }).where(eq(schema.products.id, p.id));
  const t = await ledger.rejectOrder(db, A(), o.id);
  assert.equal(t.type, "refund");
  assert.equal(t.amount, 20);
  assert.equal(await balance(kid), before);
  await assert.rejects(ledger.rejectOrder(db, A(), o.id), ledger.LedgerError);
  assert.equal(await balance(kid), before);
  const [back] = await db.select().from(schema.products).where(eq(schema.products.id, p.id));
  assert.equal(back.stock, 1);
});

test("구매·환불 뒤에도 원장 합계와 잔액이 일치한다", async () => {
  const rows = await db.select().from(schema.starTransactions).where(eq(schema.starTransactions.kidId, kid));
  assert.equal(rows.reduce((s, r) => s + r.amount, 0), await balance(kid));
});

test("주문된 적 없는 상품은 완전히 지워진다", async () => {
  const [p] = await db.insert(schema.products).values({ familyId: fam, name: "지울 것", price: 5 }).returning();
  const r = await ledger.removeProduct(db, A(), p.id);
  assert.equal(r.hardDeleted, true);
  const left = await db.select().from(schema.products).where(eq(schema.products.id, p.id));
  assert.equal(left.length, 0);
});

test("주문 기록이 있는 상품은 숨김 처리되고, 기록·처리는 그대로 된다", async () => {
  const [p] = await db.insert(schema.products).values({ familyId: fam, name: "인기 상품", price: 5, stock: 3 }).returning();
  const o = await ledger.purchase(db, K(), p.id);
  const before = await balance(kid);
  const r = await ledger.removeProduct(db, A(), p.id);
  assert.equal(r.hardDeleted, false);
  const [row] = await db.select().from(schema.products).where(eq(schema.products.id, p.id));
  assert.ok(row.deletedAt);
  assert.equal(row.isActive, false);
  await assert.rejects(ledger.purchase(db, K(), p.id), /살 수 없/);
  await assert.rejects(ledger.removeProduct(db, A(), p.id), /찾지 못/);
  // 삭제 전에 들어온 주문도 거절·환불할 수 있다
  await ledger.rejectOrder(db, A(), o.id);
  assert.equal(await balance(kid), before + 5);
});

test("다른 가족의 상품은 삭제할 수 없다", async () => {
  const [p] = await db.insert(schema.products).values({ familyId: fam2, name: "남의 것", price: 5 }).returning();
  await assert.rejects(ledger.removeProduct(db, A(), p.id), /찾지 못/);
});

test("아이는 선물 준비 중인 자기 주문을 취소하고 별·재고를 돌려받는다", async () => {
  const [p] = await db.insert(schema.products).values({ familyId: fam, name: "젤리", price: 7, stock: 2 }).returning();
  const before = await balance(kid);
  const o = await ledger.purchase(db, K(), p.id);
  const t = await ledger.cancelOrder(db, K(), o.id);
  assert.equal(t.type, "refund");
  assert.equal(t.amount, 7);
  assert.equal(await balance(kid), before);
  const [row] = await db.select().from(schema.orders).where(eq(schema.orders.id, o.id));
  assert.equal(row.status, "rejected");
  assert.equal(row.decidedBy, kid);
  const [prod] = await db.select().from(schema.products).where(eq(schema.products.id, p.id));
  assert.equal(prod.stock, 2);
  // 두 번 취소해도 한 번만 환불, 취소한 주문은 부모가 전달 완료할 수 없다
  await assert.rejects(ledger.cancelOrder(db, K(), o.id), /취소할 수 없/);
  await assert.rejects(ledger.deliverOrder(db, A(), o.id), ledger.LedgerError);
  assert.equal(await balance(kid), before);
});

test("전달 완료된 주문과 다른 아이의 주문은 취소할 수 없다", async () => {
  const [p] = await db.insert(schema.products).values({ familyId: fam, name: "풍선", price: 3 }).returning();
  const done = await ledger.purchase(db, K(), p.id);
  await ledger.deliverOrder(db, A(), done.id);
  await assert.rejects(ledger.cancelOrder(db, K(), done.id), /취소할 수 없/);
  const mine = await ledger.purchase(db, K(), p.id);
  await assert.rejects(ledger.cancelOrder(db, { uid: otherKid, fid: fam2 }, mine.id), /취소할 수 없/);
  await ledger.cancelOrder(db, K(), mine.id);
});

test("취소 뒤에도 원장 합계와 잔액이 일치한다", async () => {
  const rows = await db.select().from(schema.starTransactions).where(eq(schema.starTransactions.kidId, kid));
  assert.equal(rows.reduce((s, r) => s + r.amount, 0), await balance(kid));
});
