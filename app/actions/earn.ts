"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import * as ledger from "@/lib/ledger";
import type { FormState } from "@/lib/validation";

const run = () => db() as unknown as ledger.AnyDb;

function refresh() {
  for (const p of ["/kid", "/kid/earn", "/kid/bankbook", "/kid/shop", "/admin", "/admin/family"]) revalidatePath(p);
  revalidatePath("/admin/family/[kidId]", "page");
}

/** LedgerError는 사용자에게 보여 줄 문장이고, 그 밖의 오류는 다시 던진다. */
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

/* ---------- 아이 ---------- */

export async function requestEarn(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireRole("kid");
  const memo = String(form.get("memo") ?? "").trim().slice(0, 50);
  return attempt(
    () => ledger.requestEarn(run(), me, String(form.get("ruleId") ?? ""), memo),
    "신청했어요! 엄마·아빠가 확인하면 별이 들어와요.",
  );
}

export async function cancelEarn(requestId: string): Promise<FormState> {
  const me = await requireRole("kid");
  return attempt(() => ledger.cancelEarn(run(), me, requestId), "신청을 취소했어요.");
}

/** 축하 화면을 본 시점을 기억한다(이 기기 기준). */
export async function markCelebrated(seenAt: string) {
  const me = await requireRole("kid");
  (await cookies()).set(`rb_seen_${me.uid}`, seenAt, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

/* ---------- 부모 ---------- */

export async function approveEarn(requestId: string): Promise<FormState> {
  const me = await requireRole("admin");
  return attempt(() => ledger.approveEarn(run(), me, requestId), "승인했어요.");
}

export async function rejectEarn(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireRole("admin");
  return attempt(
    () => ledger.rejectEarn(run(), me, String(form.get("requestId") ?? ""), String(form.get("reason") ?? "")),
    "거절했어요.",
  );
}

export async function directEarn(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireRole("admin");
  const ruleId = String(form.get("ruleId") ?? "");
  const input = ruleId
    ? { ruleId }
    : { title: String(form.get("title") ?? ""), stars: Number(form.get("stars") ?? 0) };
  return attempt(() => ledger.directEarn(run(), me, String(form.get("kidId") ?? ""), input), "별을 줬어요. 아이 통장에 바로 들어갔어요.");
}

export async function adjustStars(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireRole("admin");
  const sign = form.get("direction") === "minus" ? -1 : 1;
  const amount = sign * Math.trunc(Number(form.get("amount") ?? 0));
  return attempt(
    () => ledger.adjust(run(), me, String(form.get("kidId") ?? ""), amount, String(form.get("memo") ?? "")),
    "조정했어요.",
  );
}
