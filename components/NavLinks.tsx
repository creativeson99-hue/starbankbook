"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** 지금 보고 있는 메뉴를 표시하는 링크. exact가 아니면 하위 경로도 같은 메뉴로 본다. */
function useActive(href: string, exact: boolean) {
  const path = usePathname();
  return exact ? path === href : path === href || path.startsWith(`${href}/`);
}

export function KidTab({
  href,
  label,
  icon,
  side,
}: {
  href: string;
  label: string;
  icon: string;
  side?: boolean;
}) {
  const active = useActive(href, href === "/kid");
  if (side)
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex min-h-16 items-center gap-3 rounded-2xl px-4 text-lg ${
          active ? "bg-amber-100 font-extrabold text-amber-800" : "font-semibold text-slate-600 hover:bg-amber-50"
        }`}
      >
        <span className="text-3xl" aria-hidden>
          {icon}
        </span>
        {label}
      </Link>
    );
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

export function AdminTab({ href, label, badge, side }: { href: string; label: string; badge?: number; side?: boolean }) {
  const active = useActive(href, href === "/admin");
  const badgeEl = !!badge && (
    <span className="rounded-full bg-rose-500 px-1.5 text-xs font-bold text-white" aria-label={`${badge}건`}>
      {badge}
    </span>
  );
  if (side)
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex min-h-11 items-center justify-between rounded-lg px-3 text-sm font-semibold ${
          active ? "bg-amber-100 text-amber-800" : "text-slate-600 hover:bg-slate-100"
        }`}
      >
        {label}
        {badgeEl}
      </Link>
    );
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex shrink-0 items-center gap-1 border-b-2 px-3 py-3 text-sm font-semibold ${
        active ? "border-amber-500 text-amber-700" : "border-transparent text-slate-600"
      }`}
    >
      {label}
      {badgeEl}
    </Link>
  );
}
