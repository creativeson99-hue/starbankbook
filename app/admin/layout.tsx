import { requireRole } from "@/lib/auth";
import { getTodoCounts } from "@/lib/queries";
import { LogoutButton } from "@/components/LogoutButton";
import { AdminTab } from "@/components/NavLinks";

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
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col bg-white text-base">
      <header className="flex items-center justify-between border-b border-slate-200 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <p className="font-bold">
          <span aria-hidden>⭐ </span>별 통장 관리 · {me.nick}
        </p>
        <LogoutButton />
      </header>
      <nav aria-label="관리자 메뉴" className="flex gap-1 overflow-x-auto border-b border-slate-200 px-2">
        {links.map((l) => (
          <AdminTab key={l.href} {...l} />
        ))}
      </nav>
      <main className="flex flex-1 flex-col gap-6 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</main>
    </div>
  );
}
