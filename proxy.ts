import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession, homeFor } from "@/lib/auth/token";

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
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/signup", "/kid/:path*", "/admin/:path*"],
};
