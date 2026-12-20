"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** 지금 보고 있는 메뉴를 표시하는 링크. exact가 아니면 하위 경로도 같은 메뉴로 본다. */
function useActive(href: string, exact: boolean) {
  const path = usePathname();
  return exact ? path === href : path === href || path.startsWith(`${href}/`);
}

export function KidTab({ href, label, icon }: { href: string; label: string; icon: string }) {
  const active = useActive(href, href === "/kid");
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-16 flex-col items-center justify-center gap-1 ${
        active ? "bg-amber-50 text-amber-700" : "text-slate-600"
      }`}
    >
      <span className={`text-2xl transition-transform ${active ? "scale-110" : ""}`} aria-hidden>
        {icon}
      </span>
      <span className={`text-sm ${active ? "font-extrabold" : "font-semibold"}`}>{label}</span>
    </Link>
  );
}

export function AdminTab({ href, label, badge }: { href: string; label: string; badge?: number }) {
  const active = useActive(href, href === "/admin");
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex shrink-0 items-center gap-1 border-b-2 px-3 py-3 text-sm font-semibold ${
        active ? "border-amber-500 text-amber-700" : "border-transparent text-slate-600"
      }`}
    >
      {label}
      {!!badge && (
        <span className="rounded-full bg-rose-500 px-1.5 text-xs font-bold text-white" aria-label={`${badge}건`}>
          {badge}
        </span>
      )}
    </Link>
  );
}
