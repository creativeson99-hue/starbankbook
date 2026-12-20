import { requireRole } from "@/lib/auth";
import { LogoutButton } from "@/components/LogoutButton";
import { KidTab } from "@/components/NavLinks";

const tabs = [
  { href: "/kid", label: "홈", icon: "🏠" },
  { href: "/kid/earn", label: "별 받기", icon: "🏅" },
  { href: "/kid/shop", label: "상점", icon: "🛍️" },
  { href: "/kid/bankbook", label: "통장", icon: "📒" },
];

// 폰·세로 태블릿: 아래 탭. 가로 태블릿(lg, 1024px 이상): 왼쪽 메뉴 + 넓은 본문.
export default async function KidLayout({ children }: LayoutProps<"/kid">) {
  const me = await requireRole("kid");
  return (
    <div className="flex flex-1 lg:h-dvh">
      <nav
        aria-label="아이 메뉴"
        className="hidden w-60 shrink-0 flex-col gap-2 border-r border-amber-200 bg-white px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pt-[max(1.5rem,env(safe-area-inset-top))] lg:flex"
      >
        <p className="mb-4 px-2 text-xl font-extrabold text-amber-600">
          <span aria-hidden>⭐ </span>별 통장
        </p>
        {tabs.map((t) => (
          <KidTab key={t.href} {...t} side />
        ))}
        <div className="mt-auto px-2">
          <p className="mb-1 font-bold">{me.nick}</p>
          <LogoutButton />
        </div>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col pb-28 lg:overflow-y-auto lg:pb-8">
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col md:max-w-2xl lg:max-w-5xl lg:px-4">
          <header className="flex items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] lg:hidden">
            <p className="text-lg font-bold">
              <span aria-hidden>⭐ </span>
              {me.nick}의 별 통장
            </p>
            <LogoutButton />
          </header>
          <main className="flex flex-1 flex-col px-5 pt-4 lg:pt-8">{children}</main>
        </div>
      </div>

      <nav
        aria-label="아이 메뉴"
        className="fixed inset-x-0 bottom-0 border-t border-amber-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="mx-auto grid max-w-2xl grid-cols-4">
          {tabs.map((t) => (
            <KidTab key={t.href} {...t} />
          ))}
        </div>
      </nav>
    </div>
  );
}
