"use server";

import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { timingSafeEqual } from "node:crypto";
import { db, schema } from "@/lib/db";
import {
  checkPin,
  endSession,
  hashPin,
  homeFor,
  startSession,
  LOCK_MINUTES,
  MAX_FAILED_ATTEMPTS,
} from "@/lib/auth";
import { nicknameKey, nicknameSchema, pinSchema, type FormState } from "@/lib/validation";
import { isUniqueViolation } from "@/lib/db/errors";
import { insertStarterProducts, insertStarterRules } from "@/lib/starter";

const { users, families } = schema;

// 없는 닉네임일 때도 비슷한 시간이 걸리게 해서 닉네임 존재 여부가 드러나지 않게 한다.
let dummyHash: Promise<string> | null = null;
const getDummyHash = () => (dummyHash ??= hashPin("0000"));

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const nick = nicknameSchema.safeParse(form.get("nickname") ?? "");
  const pin = pinSchema.safeParse(form.get("pin") ?? "");
  if (!nick.success || !pin.success) return { error: "닉네임과 숫자 4자리를 확인해 주세요." };

  const [user] = await db()
    .select()
    .from(users)
    .where(eq(users.nicknameKey, nicknameKey(nick.data)))
    .limit(1);

  if (!user) {
    await checkPin(pin.data, await getDummyHash());
    return { error: "닉네임 또는 비밀번호가 맞지 않아요." };
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    const mins = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
    return { error: `여러 번 틀려서 잠겼어요. ${mins}분 뒤에 다시 해 주세요.` };
  }

  if (!(await checkPin(pin.data, user.pinHash))) {
    const attempts = user.failedAttempts + 1;
    const lock = attempts >= MAX_FAILED_ATTEMPTS;
    await db()
      .update(users)
      .set({
        failedAttempts: lock ? 0 : attempts,
        lockedUntil: lock ? sql`now() + make_interval(mins => ${LOCK_MINUTES})` : null,
      })
      .where(eq(users.id, user.id));
    return {
      error: lock
        ? `여러 번 틀려서 ${LOCK_MINUTES}분 동안 잠겼어요.`
        : `닉네임 또는 비밀번호가 맞지 않아요. (${attempts}/${MAX_FAILED_ATTEMPTS})`,
    };
  }

  if (user.failedAttempts > 0 || user.lockedUntil) {
    await db().update(users).set({ failedAttempts: 0, lockedUntil: null }).where(eq(users.id, user.id));
  }

  const remember = form.get("remember") === "on";
  await startSession({ uid: user.id, fid: user.familyId, role: user.role, nick: user.nickname }, remember);
  redirect(homeFor(user.role));
}

function signupCodeMatches(input: string) {
  const expected = process.env.SIGNUP_CODE;
  if (!expected) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function signup(_prev: FormState, form: FormData): Promise<FormState> {
  if (!signupCodeMatches(String(form.get("code") ?? "")))
    return { error: "가입 코드가 맞지 않아요." };

  const nick = nicknameSchema.safeParse(form.get("nickname") ?? "");
  if (!nick.success) return { error: nick.error.issues[0].message };
  const pin = pinSchema.safeParse(form.get("pin") ?? "");
  if (!pin.success) return { error: pin.error.issues[0].message };
  if (form.get("pin") !== form.get("pinConfirm")) return { error: "비밀번호 두 개가 달라요." };

  const pinHash = await hashPin(pin.data);
  let created;
  try {
    created = await db().transaction(async (tx) => {
      const [family] = await tx
        .insert(families)
        .values({ name: `${nick.data}네 가족` })
        .returning();
      const [user] = await tx
        .insert(users)
        .values({
          familyId: family.id,
          nickname: nick.data,
          nicknameKey: nicknameKey(nick.data),
          pinHash,
          role: "admin",
        })
        .returning();
      // 새 가족은 예시 적립 규칙·상품으로 시작한다. 부모가 고치거나 끌 수 있다.
      await insertStarterRules(tx, family.id);
      await insertStarterProducts(tx, family.id);
      return user;
    });
  } catch (e) {
    if (isUniqueViolation(e)) return { error: "이미 있는 닉네임이에요. 다른 닉네임을 써 주세요." };
    throw e;
  }

  await startSession({ uid: created.id, fid: created.familyId, role: "admin", nick: created.nickname });
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/");
}
