"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { PLACES, PRODUCT_ICONS } from "@/lib/catalog";
import { insertStarterProducts, insertStarterRules } from "@/lib/starter";
import * as ledger from "@/lib/ledger";
import type { FormState } from "@/lib/validation";

const { rewardRules, products } = schema;

const intIn = (min: number, max: number, msg: string) =>
  z.coerce.number({ error: msg }).int(msg).min(min, msg).max(max, msg);

const ruleSchema = z.object({
  title: z.string().trim().min(1, "규칙 이름을 써 주세요.").max(30, "규칙 이름은 30자까지예요."),
  place: z.enum(PLACES.map((p) => p.key) as [string, ...string[]], { error: "장소를 골라 주세요." }),
  stars: intIn(1, 1000, "별 개수는 1~1000 사이 숫자예요."),
});

const productSchema = z.object({
  name: z.string().trim().min(1, "상품 이름을 써 주세요.").max(30, "상품 이름은 30자까지예요."),
  price: intIn(1, 100000, "가격은 1~100000 사이 숫자예요."),
  icon: z.enum(PRODUCT_ICONS.map((i) => i.key) as [string, ...string[]], { error: "아이콘을 골라 주세요." }),
  description: z.string().trim().max(100, "설명은 100자까지예요."),
  // 빈칸 = 무제한
  stock: z.union([z.literal(""), intIn(0, 999, "수량은 0~999 사이 숫자이거나 빈칸이에요.")]),
});

const firstError = (e: z.ZodError) => e.issues[0]?.message ?? "입력을 확인해 주세요.";
const str = (form: FormData, k: string) => String(form.get(k) ?? "");

function refresh() {
  revalidatePath("/admin/rules");
  revalidatePath("/admin/products");
  revalidatePath("/kid/earn");
  revalidatePath("/kid/shop");
}

/* ---------- 적립 규칙 ---------- */

export async function saveRule(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireRole("admin");
  const parsed = ruleSchema.safeParse({
    title: str(form, "title"),
    place: str(form, "place"),
    stars: str(form, "stars"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const values = parsed.data as { title: string; place: "school" | "academy" | "home"; stars: number };

  const id = str(form, "id");
  if (id) {
    // 이미 신청된 건은 신청 당시 별 개수(snapshot)를 그대로 쓴다.
    const updated = await db()
      .update(rewardRules)
      .set(values)
      .where(and(eq(rewardRules.id, id), eq(rewardRules.familyId, me.fid)))
      .returning({ id: rewardRules.id });
    if (!updated.length) return { error: "규칙을 찾지 못했어요." };
  } else {
    await db().insert(rewardRules).values({ ...values, familyId: me.fid });
  }
  refresh();
  return { ok: id ? "저장했어요." : `"${values.title}" 규칙을 만들었어요.` };
}

export async function setRuleActive(id: string, active: boolean) {
  const me = await requireRole("admin");
  await db()
    .update(rewardRules)
    .set({ isActive: active })
    .where(and(eq(rewardRules.id, id), eq(rewardRules.familyId, me.fid)));
  refresh();
}

export async function loadStarterRules() {
  const me = await requireRole("admin");
  const [{ n }] = await db().select({ n: count() }).from(rewardRules).where(eq(rewardRules.familyId, me.fid));
  if (n === 0) await insertStarterRules(db(), me.fid);
  refresh();
}

/* ---------- 상점 상품 ---------- */

export async function saveProduct(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireRole("admin");
  const parsed = productSchema.safeParse({
    name: str(form, "name"),
    price: str(form, "price"),
    icon: str(form, "icon"),
    description: str(form, "description"),
    stock: str(form, "stock").trim(),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { stock, description, ...rest } = parsed.data;
  const values = { ...rest, description: description || null, stock: stock === "" ? null : stock };

  const id = str(form, "id");
  if (id) {
    // 이미 들어온 주문은 주문 당시 이름·가격(snapshot)을 그대로 쓴다.
    const updated = await db()
      .update(products)
      .set(values)
      .where(and(eq(products.id, id), eq(products.familyId, me.fid), isNull(products.deletedAt)))
      .returning({ id: products.id });
    if (!updated.length) return { error: "상품을 찾지 못했어요." };
  } else {
    await db().insert(products).values({ ...values, familyId: me.fid });
  }
  refresh();
  return { ok: id ? "저장했어요." : `"${values.name}" 상품을 올렸어요.` };
}

export async function setProductActive(id: string, active: boolean) {
  const me = await requireRole("admin");
  await db()
    .update(products)
    .set({ isActive: active })
    .where(and(eq(products.id, id), eq(products.familyId, me.fid), isNull(products.deletedAt)));
  refresh();
}

export async function loadStarterProducts() {
  const me = await requireRole("admin");
  const [{ n }] = await db()
    .select({ n: count() })
    .from(products)
    .where(and(eq(products.familyId, me.fid), isNull(products.deletedAt)));
  if (n === 0) await insertStarterProducts(db(), me.fid);
  refresh();
}

/** 상품 삭제: 주문 기록이 없으면 완전히, 있으면 숨김 처리 (lib/ledger.ts removeProduct) */
export async function deleteProduct(id: string): Promise<FormState> {
  const me = await requireRole("admin");
  try {
    const { name } = await ledger.removeProduct(db() as unknown as ledger.AnyDb, me, id);
    refresh();
    return { ok: `"${name}"을(를) 삭제했어요.` };
  } catch (e) {
    if (e instanceof ledger.LedgerError) return { error: e.message };
    throw e;
  }
}
