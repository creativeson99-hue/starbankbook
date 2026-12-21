import { requireRole } from "@/lib/auth";
import { getTodoCounts } from "@/lib/queries";
import { LogoutButton } from "@/components/LogoutButton";
import { AdminTab } from "@/components/NavLinks";

// 화면 틀(제목·메뉴)은 고정하고 내용 칸만 스크롤한다.
// 폰·세로 태블릿: 위쪽 가로 메뉴. 가로 태블릿(lg): 왼쪽 메뉴.
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const me = await requireRole("admin");
  const todo = await getTodoCounts(me.fid);
  const links = [
    { href: "/admin", label: "홈", badge: todo.pendingEarns },
    { href: "/admin/family", label: "가족" },
    { href: "/admin/rules", label: "적립 규칙" },
    { href: "/admin/products", label: "상품" },
    { href: "/admin/orders", label: "주문", badge: todo.preparingOrders },
  ];
  return (
    <div className="flex min-h-0 flex-1 bg-white text-base">
      <nav
        aria-label="관리자 메뉴"
        className="hidden w-52 shrink-0 flex-col gap-1 border-r border-slate-200 bg-slate-50 px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pt-[max(1rem,env(safe-area-inset-top))] lg:flex"
      >
        <p className="mb-3 px-3 font-extrabold">
          <span aria-hidden>⭐ </span>별 통장 관리
        </p>
        {links.map((l) => (
          <AdminTab key={l.href} {...l} side />
        ))}
        <div className="mt-auto px-3">
          <p className="mb-1 text-sm font-semibold">{me.nick}</p>
          <LogoutButton />
        </div>
      </nav>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="shrink-0 lg:hidden">
          <header className="mx-auto flex max-w-2xl items-center justify-between border-b border-slate-200 px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
            <p className="font-bold">
              <span aria-hidden>⭐ </span>별 통장 관리 · {me.nick}
            </p>
            <LogoutButton />
          </header>
          <nav aria-label="관리자 메뉴" className="mx-auto flex max-w-2xl gap-1 overflow-x-auto border-b border-slate-200 px-2">
            {links.map((l) => (
              <AdminTab key={l.href} {...l} />
            ))}
          </nav>
        </div>
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:max-w-6xl lg:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
