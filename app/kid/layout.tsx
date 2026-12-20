import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { LogoutButton } from "@/components/LogoutButton";

const tabs = [
  { href: "/kid", label: "홈", icon: "🏠" },
  { href: "/kid/shop", label: "상점", icon: "🛍️" },
  { href: "/kid/bankbook", label: "통장", icon: "📒" },
];

export default async function KidLayout({ children }: LayoutProps<"/kid">) {
  const me = await requireRole("kid");
  return (
    <div className="flex flex-1 flex-col pb-24">
      <header className="flex items-center justify-between px-5 pt-5">
        <p className="text-lg font-bold">{me.nick}의 통장</p>
        <LogoutButton />
      </header>
      <main className="flex flex-1 flex-col px-5 pt-4">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 grid grid-cols-3 border-t border-amber-200 bg-white">
        {tabs.map((t) => (
          <Link key={t.href} href={t.href} className="flex min-h-16 flex-col items-center justify-center gap-1">
            <span className="text-2xl" aria-hidden>
              {t.icon}
            </span>
            <span className="text-sm font-semibold">{t.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
