import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { pendingCelebration } from "@/lib/celebrate";
import type { AnyDb } from "@/lib/ledger";
import { getBalance, getMyEarnRequests, getMyOrders } from "@/lib/queries";
import { Celebration } from "@/components/KidEarn";

export default async function KidHome() {
  const me = await requireRole("kid");
  const [balance, requests, myOrders, fresh] = await Promise.all([
    getBalance(me.uid),
    getMyEarnRequests(me.uid),
    getMyOrders(me.uid),
    pendingCelebration(db() as unknown as AnyDb, me.uid),
  ]);
  const pending = requests.filter((r) => r.status === "pending").length;
  const rejected = requests.filter((r) => r.status === "rejected").length;
  const gifts = myOrders.filter((o) => o.status === "preparing").length;

  return (
    <div className="flex h-full flex-col">
      <Celebration items={fresh} />
      {/* 한 화면에 맞춤: 잔액 카드가 남는 높이를 채우고 버튼은 아래. 가로 태블릿은 왼쪽 잔액·알림, 오른쪽 큰 버튼 */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 lg:grid lg:grid-cols-[3fr_2fr] lg:grid-rows-[minmax(0,1fr)] lg:gap-6">
        <div className="flex min-h-0 flex-1 flex-col gap-3 lg:gap-4">
          <section className="flex min-h-0 flex-1 flex-col justify-center rounded-3xl bg-white p-4 text-center shadow-sm ring-1 ring-amber-200 lg:py-12">
            <p className="text-lg text-slate-500 lg:text-2xl">내가 모은 별</p>
            <p className="mt-2 text-6xl font-extrabold text-amber-500 lg:text-8xl [@media(max-height:640px)]:text-5xl">
              <span aria-hidden>⭐ </span>
              {balance.toLocaleString("ko-KR")}
            </p>
          </section>
          {(pending > 0 || rejected > 0) && (
            <Link href="/kid/earn" className="shrink-0 rounded-2xl bg-white px-4 py-2.5 text-center ring-1 ring-amber-200">
              {pending > 0 && <span>⏳ 확인 중인 신청 {pending}건</span>}
              {pending > 0 && rejected > 0 && <span> · </span>}
              {rejected > 0 && <span className="text-rose-700">💬 다시 확인할 신청 {rejected}건</span>}
            </Link>
          )}
          {gifts > 0 && (
            <Link href="/kid/shop" className="shrink-0 rounded-2xl bg-white px-4 py-2.5 text-center ring-1 ring-amber-200">
              🎁 엄마·아빠가 선물 {gifts}개를 준비하고 있어요
            </Link>
          )}
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-1 lg:grid-rows-2 lg:gap-6">
          <Link
            href="/kid/earn"
            className="flex h-32 flex-col items-center justify-center gap-2 rounded-3xl bg-amber-400 text-xl font-bold text-white shadow-sm lg:h-auto lg:text-3xl [@media(max-height:640px)]:h-24"
          >
            <span className="text-4xl lg:text-6xl" aria-hidden>
              🏅
            </span>
            별 받기
          </Link>
          <Link
            href="/kid/shop"
            className="flex h-32 flex-col items-center justify-center gap-2 rounded-3xl bg-sky-400 text-xl font-bold text-white shadow-sm lg:h-auto lg:text-3xl [@media(max-height:640px)]:h-24"
          >
            <span className="text-4xl lg:text-6xl" aria-hidden>
              🛍️
            </span>
            상점 가기
          </Link>
        </div>
      </div>
    </div>
  );
}
