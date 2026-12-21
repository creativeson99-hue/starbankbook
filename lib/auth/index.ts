import "server-only";
// 인증 모듈의 유일한 공개 진입점. 나중에 정식 인증 시스템으로 바꿀 때 이 폴더만 교체한다.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import {
  SESSION_COOKIE,
  cookieOptions,
  signSession,
  verifySession,
  homeFor,
  type SessionPayload,
} from "./token";

export type { SessionPayload };
export { homeFor };

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MINUTES = 10;

export function hashPin(pin: string) {
  return bcrypt.hash(pin, 10);
}

export function checkPin(pin: string, hash: string) {
  return bcrypt.compare(pin, hash);
}

/** 로그인 쿠키를 만든다. remember=true면 자동 로그인(30일, 쓰는 동안 연장). */
export async function startSession(p: SessionPayload, remember = false) {
  const token = await signSession({ ...p, rem: remember });
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(remember));
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getSession() {
  return verifySession((await cookies()).get(SESSION_COOKIE)?.value);
}

/** 서버 컴포넌트·액션에서 역할을 확인한다. proxy와 별개로 서버에서 다시 검사한다. */
export async function requireRole(role: SessionPayload["role"]) {
  const s = await getSession();
  if (!s) redirect("/");
  if (s.role !== role) redirect(homeFor(s.role));
  return s;
}
