// 세션 토큰 서명·검증. proxy.ts와 서버 코드가 함께 쓴다(DB 접근 없음).
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "rb_session";
/** 자동 로그인: 30일, 쓰는 동안 계속 연장 */
export const REMEMBER_MAX_AGE = 60 * 60 * 24 * 30;
/** 자동 로그인 안 함: 브라우저를 닫으면 끝(쿠키에 기한 없음), 늦어도 12시간 */
export const SHORT_MAX_AGE = 60 * 60 * 12;
/** 자동 로그인 세션은 발급 후 하루가 지나면 다음 방문 때 새로 발급(30일 연장) */
export const RENEW_AFTER = 60 * 60 * 24;

export type SessionPayload = {
  uid: string;
  fid: string;
  role: "admin" | "kid";
  nick: string;
  /** 자동 로그인 여부 */
  rem?: boolean;
};

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET은 32자 이상이어야 합니다.");
  return new TextEncoder().encode(s);
}

export async function signSession(p: SessionPayload) {
  return new SignJWT({ ...p, rem: !!p.rem })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${p.rem ? REMEMBER_MAX_AGE : SHORT_MAX_AGE}s`)
    .sign(secret());
}

/** 쿠키 옵션: 자동 로그인이면 30일 유지, 아니면 브라우저를 닫을 때 지워지는 쿠키 */
export function cookieOptions(rem: boolean) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    ...(rem ? { maxAge: REMEMBER_MAX_AGE } : {}),
  };
}

export async function verifySession(
  token: string | undefined,
): Promise<(SessionPayload & { iat: number }) | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    const { uid, fid, role, nick, rem, iat } = payload as Partial<SessionPayload> & { iat?: number };
    if (!uid || !fid || (role !== "admin" && role !== "kid") || !nick) return null;
    return { uid, fid, role, nick, rem: rem === true, iat: iat ?? 0 };
  } catch {
    return null;
  }
}

export function homeFor(role: SessionPayload["role"]) {
  return role === "admin" ? "/admin" : "/kid";
}
