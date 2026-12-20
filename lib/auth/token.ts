// 세션 토큰 서명·검증. proxy.ts와 서버 코드가 함께 쓴다(DB 접근 없음).
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "rb_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30일

export type SessionPayload = {
  uid: string;
  fid: string;
  role: "admin" | "kid";
  nick: string;
};

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET은 32자 이상이어야 합니다.");
  return new TextEncoder().encode(s);
}

export async function signSession(p: SessionPayload) {
  return new SignJWT(p)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secret());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    const { uid, fid, role, nick } = payload as Partial<SessionPayload>;
    if (!uid || !fid || (role !== "admin" && role !== "kid") || !nick) return null;
    return { uid, fid, role, nick };
  } catch {
    return null;
  }
}

export function homeFor(role: SessionPayload["role"]) {
  return role === "admin" ? "/admin" : "/kid";
}
