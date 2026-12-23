"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { hashPin, requireRole } from "@/lib/auth";
import { clearAttempts, loginKey } from "@/lib/auth/attempts";
import type { AnyDb } from "@/lib/ledger";
import { nicknameKey, nicknameSchema, pinSchema, type FormState } from "@/lib/validation";
import { isUniqueViolation } from "@/lib/db/errors";

const { users } = schema;
const MAX_ADMINS = 2;

/** 아이 또는 두 번째 부모 계정을 만든다. */
export async function addMember(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireRole("admin");
  const role = form.get("role") === "admin" ? "admin" : "kid";

  const nick = nicknameSchema.safeParse(form.get("nickname") ?? "");
  if (!nick.success) return { error: nick.error.issues[0].message };
  const pin = pinSchema.safeParse(form.get("pin") ?? "");
  if (!pin.success) return { error: pin.error.issues[0].message };

  if (role === "admin") {
    const [{ n }] = await db()
      .select({ n: count() })
      .from(users)
      .where(and(eq(users.familyId, me.fid), eq(users.role, "admin")));
    if (n >= MAX_ADMINS) return { error: `부모 계정은 가족당 ${MAX_ADMINS}명까지예요.` };
  }

  try {
    await db()
      .insert(users)
      .values({
        familyId: me.fid,
        nickname: nick.data,
        nicknameKey: nicknameKey(nick.data),
        pinHash: await hashPin(pin.data),
        role,
      });
  } catch (e) {
    if (isUniqueViolation(e)) return { error: "이미 있는 닉네임이에요. 다른 닉네임을 써 주세요." };
    throw e;
  }

  revalidatePath("/admin/family");
  return { ok: `${nick.data} 계정을 만들었어요.` };
}

/** 가족 구성원의 비밀번호를 다시 정한다. 잠금도 함께 풀린다. */
export async function resetPin(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireRole("admin");
  const userId = String(form.get("userId") ?? "");
  const pin = pinSchema.safeParse(form.get("pin") ?? "");
  if (!pin.success) return { error: pin.error.issues[0].message };

  const updated = await db()
    .update(users)
    .set({ pinHash: await hashPin(pin.data) })
    .where(and(eq(users.id, userId), eq(users.familyId, me.fid)))
    .returning({ nickname: users.nickname, nicknameKey: users.nicknameKey });

  if (updated.length === 0) return { error: "가족 구성원을 찾지 못했어요." };
  await clearAttempts(db() as unknown as AnyDb, loginKey(updated[0].nicknameKey));
  revalidatePath("/admin/family");
  return { ok: `${updated[0].nickname}의 비밀번호를 바꿨어요.` };
}
