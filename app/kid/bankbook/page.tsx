import { requireRole } from "@/lib/auth";
import { getBalance, getMyEarnRequests, getMyOrders, getTransactions } from "@/lib/queries";
import { Bankbook } from "@/components/Bankbook";

export default async function KidBankbookPage() {
  const me = await requireRole("kid");
  const [balance, txs, requests, myOrders] = await Promise.all([
    getBalance(me.uid),
    getTransactions(me.uid),
    getMyEarnRequests(me.uid),
    getMyOrders(me.uid),
  ]);
  const gifts = myOrders.filter((o) => o.status === "preparing").length;
  const pending = requests.filter((r) => r.status === "pending");
  const waiting = pending.reduce((s, r) => s + r.starsSnapshot, 0);

  return (
    // 가로 태블릿: 왼쪽에 잔액 카드 고정, 오른쪽에 내역
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[18rem_1fr] lg:items-start lg:gap-8">
      <header className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-amber-200 lg:sticky lg:top-8">
        <p className="text-slate-500">내 통장</p>
        <p className="text-4xl font-extrabold text-amber-500">⭐ {balance.toLocaleString("ko-KR")}</p>
        {pending.length > 0 && (
          <p className="mt-1 text-sm text-slate-500">
            확인 중인 신청 {pending.length}건 · 별 {waiting}개 들어올 예정
          </p>
        )}
        {gifts > 0 && <p className="mt-1 text-sm text-slate-500">선물 준비 중 {gifts}건</p>}
      </header>
      <Bankbook items={txs} emptyText="아직 통장 내역이 없어요. 별을 받으면 여기에 적혀요!" />
    </div>
  );
}
