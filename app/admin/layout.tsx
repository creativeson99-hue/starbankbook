import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { LogoutButton } from "@/components/LogoutButton";

const links = [
  { href: "/admin", label: "홈" },
  { href: "/admin/family", label: "가족" },
  { href: "/admin/rules", label: "적립 규칙" },
  { href: "/admin/products", label: "상품" },
  { href: "/admin/orders", label: "주문" },
];

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const me = await requireRole("admin");
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col bg-white text-base">
      <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <p className="font-bold">
          <span aria-hidden>⭐ </span>관리자 · {me.nick}
        </p>
        <LogoutButton />
      </header>
      <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 px-2">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="shrink-0 px-3 py-3 text-sm font-semibold text-slate-600">
            {l.label}
          </Link>
        ))}
      </nav>
      <main className="flex flex-1 flex-col gap-6 p-4">{children}</main>
    </div>
  );
}
