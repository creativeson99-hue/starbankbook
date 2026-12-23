// 로그인·가입 코드 시도 횟수 제한.
// - 맞는지 확인하기 "전에" 횟수부터 센다. 한 문장(upsert)이라 동시에 여러 번 보내도 빠짐없이 세어진다.
// - 닉네임이 있든 없든 똑같이 센다. 그래서 횟수·잠금 문구로 닉네임이 있는지 알아낼 수 없다.
import { eq, sql } from "drizzle-orm";
import type { AnyDb } from "../ledger";
import { authAttempts } from "../db/schema";

export const MAX_LOGIN_ATTEMPTS = 5;
export const MAX_SIGNUP_ATTEMPTS = 10;
export const LOCK_MINUTES = 10;

export const loginKey = (nicknameKey: string) => `login:${nicknameKey}`;
/** 가입 코드는 서비스 전체에서 하나로 센다. 접속 주소(IP)를 저장하지 않아도 되고, 주소를 바꿔 피할 수도 없다. */
export const SIGNUP_KEY = "signup";

export type Attempt =
  | { allowed: true; count: number; last: boolean }
  | { allowed: false; minutesLeft: number };

/** 시도 한 번을 먼저 기록하고, 확인해도 되는지 알려 준다. max번째 시도까지 허용하고 그때 잠근다. */
export async function takeAttempt(db: AnyDb, key: string, max: number): Promise<Attempt> {
  const expired = sql`${authAttempts.lockedUntil} <= now()`;
  const lock = sql`now() + make_interval(mins => ${LOCK_MINUTES}::int)`;
  const [row] = await db
    .insert(authAttempts)
    .values({ key, count: 1 })
    .onConflictDoUpdate({
      target: authAttempts.key,
      set: {
        count: sql`case when ${expired} then 1 else ${authAttempts.count} + 1 end`,
        // 잠긴 동안 더 시도해도 잠금 시간은 늘어나지 않는다.
        lockedUntil: sql`case
          when ${expired} then null
          when ${authAttempts.lockedUntil} is not null then ${authAttempts.lockedUntil}
          when ${authAttempts.count} + 1 >= ${max}::int then ${lock}
          else null end`,
        updatedAt: sql`now()`,
      },
    })
    .returning({
      count: authAttempts.count,
      minutesLeft: sql<number>`greatest(1, ceil(extract(epoch from ${authAttempts.lockedUntil} - now()) / 60))::int`,
    });
  if (row.count > max) return { allowed: false, minutesLeft: row.minutesLeft };
  return { allowed: true, count: row.count, last: row.count === max };
}

/** 성공했거나 부모가 비밀번호를 다시 정했을 때: 횟수와 잠금을 지운다. */
export async function clearAttempts(db: AnyDb, key: string) {
  await db.delete(authAttempts).where(eq(authAttempts.key, key));
}

/** 하루 넘게 쓰이지 않은 기록을 지운다(없는 닉네임으로 쌓인 줄 정리). */
export async function pruneAttempts(db: AnyDb) {
  await db.delete(authAttempts).where(sql`${authAttempts.updatedAt} < now() - interval '1 day'`);
}
