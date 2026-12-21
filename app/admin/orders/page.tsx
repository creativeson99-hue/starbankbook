import { requireRole } from "@/lib/auth";
import { getFamilyOrders } from "@/lib/queries";
import { iconOf } from "@/lib/catalog";
import { fmtDay, fmtTime } from "@/lib/format";
import { OrderActions } from "@/components/Shop";

export default async function OrdersPage() {
  const me = await requireRole("admin");
  const [preparing, recent] = await Promise.all([
    getFamilyOrders(me.fid, "preparing"),
    getFamilyOrders(me.fid, undefined, 30),
  ]);
  const done = recent.filter((o) => o.status !== "preparing");

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
      <section>
        <h1 className="text-lg font-bold">선물 준비 중 ({preparing.length})</h1>
        <p className="mb-3 text-sm text-slate-500">
          아이가 산 상품이에요. 별은 이미 빠졌어요. 선물을 건네면 &ldquo;전달 완료&rdquo;, 줄 수 없으면 &ldquo;거절&rdquo;을
          누르세요. 거절하면 별이 돌아가요.
        </p>
        {preparing.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-slate-600">준비할 선물이 없어요.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {preparing.map((o) => (
              <li key={o.id} className="rounded-xl p-4 ring-1 ring-slate-200">
                <div className="flex items-center gap-3">
                  <span className="text-3xl" aria-hidden>
                    {iconOf(o.productIcon)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">
                      {o.kidName} · {o.name}
                    </span>
                    <span className="text-sm text-slate-500">
                      {fmtDay(o.createdAt)} {fmtTime(o.createdAt)}
                    </span>
                  </span>
                  <span className="shrink-0 font-extrabold text-amber-600">⭐ {o.price}</span>
                </div>
                <OrderActions id={o.id} name={o.name} price={o.price} />
              </li>
            ))}
          </ul>
        )}
      </section>
      {done.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">지난 주문</h2>
          <ul className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
            {done.map((o) => (
              <li key={o.id} className="flex items-center gap-3 px-4 py-3">
                <span className="text-2xl" aria-hidden>
                  {iconOf(o.productIcon)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    {o.kidName} · {o.name}
                  </span>
                  <span className="text-sm text-slate-500">
                    {o.decidedAt ? fmtDay(o.decidedAt) : fmtDay(o.createdAt)} ·{" "}
                    {o.status === "delivered" ? "전달 완료" : o.byKid ? `아이가 취소 · 별 ${o.price}개 환불` : `거절 · 별 ${o.price}개 환불`}
                  </span>
                </span>
                <span className={o.status === "delivered" ? "text-emerald-600" : "text-slate-400"}>
                  {o.status === "delivered" ? "✓" : "↩"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
