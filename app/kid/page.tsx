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
      <section className="rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-amber-200">
        <p className="text-lg text-slate-500">내가 모은 별</p>
        <p className="mt-2 text-6xl font-extrabold text-amber-500">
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
      <div className="grid grid-cols-2 gap-4">
        <Link
          href="/kid/earn"
          className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-3xl bg-amber-400 text-xl font-bold text-white shadow-sm"
        >
          <span className="text-4xl" aria-hidden>
            🏅
          </span>
          별 받기
        </Link>
        <Link
          href="/kid/shop"
          className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-3xl bg-sky-400 text-xl font-bold text-white shadow-sm"
        >
          <span className="text-4xl" aria-hidden>
            🛍️
          </span>
          상점 가기
        </Link>
      </div>
    </div>
  );
}
