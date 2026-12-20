import Link from "next/link";
import { cookies } from "next/headers";
import { requireRole } from "@/lib/auth";
import { getBalance, getEarnsSince, getMyEarnRequests, getMyOrders } from "@/lib/queries";
import { Celebration } from "@/components/KidEarn";

export default async function KidHome() {
  const me = await requireRole("kid");
  const seenRaw = (await cookies()).get(`rb_seen_${me.uid}`)?.value;
  const seen = seenRaw ? new Date(seenRaw) : null;
  const [balance, requests, myOrders, fresh] = await Promise.all([
    getBalance(me.uid),
    getMyEarnRequests(me.uid),
    getMyOrders(me.uid),
    seen && !isNaN(seen.getTime()) ? getEarnsSince(me.uid, seen) : Promise.resolve([]),
  ]);
  const pending = requests.filter((r) => r.status === "pending").length;
  const rejected = requests.filter((r) => r.status === "rejected").length;
  const gifts = myOrders.filter((o) => o.status === "preparing").length;
  // 축하를 본 시점: 새 적립이 있으면 그중 마지막, 없으면 지금
  const seenAt = (fresh.at(-1)?.createdAt ?? new Date()).toISOString();

  return (
    <div className="flex flex-col gap-6">
      <Celebration items={fresh} seenAt={seenAt} baselineOnly={!seen} />
      {/* 가로 태블릿: 왼쪽 잔액·알림, 오른쪽 큰 버튼 두 개 */}
      <div className="flex flex-col gap-6 lg:grid lg:min-h-[calc(100dvh-8rem)] lg:grid-cols-[3fr_2fr] lg:items-stretch">
        <div className="flex flex-col gap-4">
          <section className="rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-amber-200 lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:py-12">
            <p className="text-lg text-slate-500 lg:text-2xl">내가 모은 별</p>
            <p className="mt-2 text-6xl font-extrabold text-amber-500 lg:text-8xl">
              <span aria-hidden>⭐ </span>
              {balance.toLocaleString("ko-KR")}
            </p>
          </section>
          {(pending > 0 || rejected > 0) && (
            <Link href="/kid/earn" className="rounded-2xl bg-white px-4 py-3 text-center ring-1 ring-amber-200">
              {pending > 0 && <span>⏳ 확인 중인 신청 {pending}건</span>}
              {pending > 0 && rejected > 0 && <span> · </span>}
              {rejected > 0 && <span className="text-rose-700">💬 다시 확인할 신청 {rejected}건</span>}
            </Link>
          )}
          {gifts > 0 && (
            <Link href="/kid/shop" className="rounded-2xl bg-white px-4 py-3 text-center ring-1 ring-amber-200">
              🎁 엄마·아빠가 선물 {gifts}개를 준비하고 있어요
            </Link>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-1 lg:grid-rows-2 lg:gap-6">
          <Link
            href="/kid/earn"
            className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-3xl bg-amber-400 lg:min-h-0 lg:flex-1 lg:text-3xl text-xl font-bold text-white shadow-sm"
          >
            <span className="text-4xl lg:text-6xl" aria-hidden>
              🏅
            </span>
            별 받기
          </Link>
          <Link
            href="/kid/shop"
            className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-3xl bg-sky-400 lg:min-h-0 lg:flex-1 lg:text-3xl text-xl font-bold text-white shadow-sm"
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
