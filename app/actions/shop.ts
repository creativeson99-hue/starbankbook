"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import * as ledger from "@/lib/ledger";
import type { FormState } from "@/lib/validation";

const run = () => db() as unknown as ledger.AnyDb;

function refresh() {
  for (const p of ["/kid", "/kid/shop", "/kid/bankbook", "/admin", "/admin/orders", "/admin/products", "/admin/family"])
    revalidatePath(p);
  revalidatePath("/admin/family/[kidId]", "page");
}

async function attempt(fn: () => Promise<unknown>, ok: string): Promise<FormState> {
  try {
    await fn();
  } catch (e) {
    if (e instanceof ledger.LedgerError) return { error: e.message };
    throw e;
  }
  refresh();
  return { ok };
}

export async function buy(productId: string): Promise<FormState> {
  const me = await requireRole("kid");
  return attempt(() => ledger.purchase(run(), me, productId), "샀어요! 엄마·아빠가 선물을 준비할 거예요.");
}

/** 아이가 선물 준비 중인 주문을 취소한다(별·재고 환불). */
export async function cancelOrder(orderId: string): Promise<FormState> {
  const me = await requireRole("kid");
  return attempt(() => ledger.cancelOrder(run(), me, orderId), "취소했어요. 별을 돌려받았어요.");
}

export async function deliverOrder(orderId: string): Promise<FormState> {
  const me = await requireRole("admin");
  return attempt(() => ledger.deliverOrder(run(), me, orderId), "전달 완료로 바꿨어요.");
}

export async function rejectOrder(orderId: string): Promise<FormState> {
  const me = await requireRole("admin");
  return attempt(() => ledger.rejectOrder(run(), me, orderId), "거절하고 별을 돌려줬어요.");
}
