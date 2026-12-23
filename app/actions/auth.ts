"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { after } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { db, schema } from "@/lib/db";
import {
  checkPin,
  endSession,
  hashPin,
  homeFor,
  startSession,
} from "@/lib/auth";
import {
  LOCK_MINUTES,
  MAX_LOGIN_ATTEMPTS,
  MAX_SIGNUP_ATTEMPTS,
  SIGNUP_KEY,
  clearAttempts,
  loginKey,
  pruneAttempts,
  takeAttempt,
} from "@/lib/auth/attempts";
import type { AnyDb } from "@/lib/ledger";
import { nicknameKey, nicknameSchema, pinSchema, type FormState } from "@/lib/validation";
import { isUniqueViolation } from "@/lib/db/errors";
import { insertStarterProducts, insertStarterRules } from "@/lib/starter";

const { users, families } = schema;

const run = () => db() as unknown as AnyDb;

// 없는 닉네임도 비밀번호 비교를 똑같이 해서 응답 시간으로 구분되지 않게 한다(아무도 모르는 임의 값의 해시).
const DUMMY_HASH = "$2b$10$HupHaiLCphealwc/z5EjTOZtXwMSDAX4C2UHR50zp0gx5FJ6ZgwJ6";

const lockedMessage = (mins: number) => `여러 번 틀려서 잠겼어요. ${mins}분 뒤에 다시 해 주세요.`;

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const nick = nicknameSchema.safeParse(form.get("nickname") ?? "");
  const pin = pinSchema.safeParse(form.get("pin") ?? "");
  if (!nick.success || !pin.success) return { error: "닉네임과 숫자 4자리를 확인해 주세요." };

  const key = nicknameKey(nick.data);
  after(() => pruneAttempts(run()));

  // 확인하기 전에 횟수부터 센다. 닉네임이 있든 없든 여기부터 문구까지 똑같다.
  const attempt = await takeAttempt(run(), loginKey(key), MAX_LOGIN_ATTEMPTS);
  if (!attempt.allowed) return { error: lockedMessage(attempt.minutesLeft) };

  const [user] = await db().select().from(users).where(eq(users.nicknameKey, key)).limit(1);
  const pinOk = await checkPin(pin.data, user?.pinHash ?? DUMMY_HASH);
  if (!user || !pinOk) {
    return {
      error: attempt.last
        ? `여러 번 틀려서 ${LOCK_MINUTES}분 동안 잠겼어요.`
        : `닉네임 또는 비밀번호가 맞지 않아요. (${attempt.count}/${MAX_LOGIN_ATTEMPTS})`,
    };
  }

  await clearAttempts(run(), loginKey(key));
  const remember = form.get("remember") === "on";
  await startSession({ uid: user.id, fid: user.familyId, role: user.role, nick: user.nickname }, remember);
  redirect(homeFor(user.role));
}

function signupCodeMatches(input: string) {
  const expected = process.env.SIGNUP_CODE;
  if (!expected) return false;
  // 길이가 달라도 같은 시간이 걸리도록 해시끼리 비교한다.
  const a = createHash("sha256").update(input).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function signup(_prev: FormState, form: FormData): Promise<FormState> {
  const attempt = await takeAttempt(run(), SIGNUP_KEY, MAX_SIGNUP_ATTEMPTS);
  if (!attempt.allowed) return { error: lockedMessage(attempt.minutesLeft) };
  if (!signupCodeMatches(String(form.get("code") ?? ""))) return { error: "가입 코드가 맞지 않아요." };
  await clearAttempts(run(), SIGNUP_KEY);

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
