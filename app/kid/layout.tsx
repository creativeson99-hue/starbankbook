import { requireRole } from "@/lib/auth";
import { LogoutButton } from "@/components/LogoutButton";
import { KidTab } from "@/components/NavLinks";

const tabs = [
  { href: "/kid", label: "홈", icon: "🏠" },
  { href: "/kid/earn", label: "별 받기", icon: "🏅" },
  { href: "/kid/shop", label: "상점", icon: "🛍️" },
  { href: "/kid/bankbook", label: "통장", icon: "📒" },
];

export default async function KidLayout({ children }: LayoutProps<"/kid">) {
  const me = await requireRole("kid");
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col pb-28">
      <header className="flex items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <p className="text-lg font-bold">
          <span aria-hidden>⭐ </span>
          {me.nick}의 별 통장
        </p>
        <LogoutButton />
      </header>
      <main className="flex flex-1 flex-col px-5 pt-4">{children}</main>
      <nav
        aria-label="아이 메뉴"
        className="fixed inset-x-0 bottom-0 border-t border-amber-200 bg-white pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4">
          {tabs.map((t) => (
            <KidTab key={t.href} {...t} />
          ))}
        </div>
      </nav>
    </div>
  );
}
