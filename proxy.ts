import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, RENEW_AFTER, cookieOptions, homeFor, signSession, verifySession } from "@/lib/auth/token";

// 1차 관문: 로그인 여부와 역할에 따라 화면을 나눈다.
// 실제 데이터 접근 권한은 서버 액션·페이지에서 requireRole로 다시 확인한다.
export async function proxy(req: NextRequest) {
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  const path = req.nextUrl.pathname;
  const isPublic = path === "/" || path === "/signup";

  if (!session) {
    if (isPublic) return NextResponse.next();
    return NextResponse.redirect(new URL("/", req.url));
  }

  const home = homeFor(session.role);
  if (isPublic) return NextResponse.redirect(new URL(home, req.url));
  if (path.startsWith("/admin") && session.role !== "admin")
    return NextResponse.redirect(new URL(home, req.url));
  if (path.startsWith("/kid") && session.role !== "kid")
    return NextResponse.redirect(new URL(home, req.url));

  const res = NextResponse.next();
  // 자동 로그인: 발급 후 하루가 지났으면 새로 발급해 30일을 다시 채운다(쓰는 동안 로그아웃되지 않음).
  if (session.rem && Date.now() / 1000 - session.iat > RENEW_AFTER) {
    const { uid, fid, role, nick } = session;
    res.cookies.set(SESSION_COOKIE, await signSession({ uid, fid, role, nick, rem: true }), cookieOptions(true));
  }
  return res;
}

export const config = {
  matcher: ["/", "/signup", "/kid/:path*", "/admin/:path*"],
};
