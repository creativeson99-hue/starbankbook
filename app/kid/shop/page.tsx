import { requireRole } from "@/lib/auth";
import { getBalance, getMyOrders, getProducts } from "@/lib/queries";
import { iconOf } from "@/lib/catalog";
import { CancelOrderButton, ShopCard } from "@/components/Shop";

const STATUS = {
  preparing: { label: "선물 준비 중", cls: "bg-amber-100 text-amber-800" },
  delivered: { label: "받았어요", cls: "bg-emerald-100 text-emerald-800" },
  rejected: { label: "취소됨 · 별 돌려받음", cls: "bg-slate-100 text-slate-600" },
} as const;

const statusLabel = (o: { status: keyof typeof STATUS; byKid: boolean | null }) =>
  o.status === "rejected" ? (o.byKid ? "내가 취소 · 별 돌려받음" : "엄마·아빠가 취소 · 별 돌려받음") : STATUS[o.status].label;

export default async function KidShopPage() {
  const me = await requireRole("kid");
  const [items, balance, orders] = await Promise.all([
    getProducts(me.fid, true),
    getBalance(me.uid),
    getMyOrders(me.uid),
  ]);

  return (
    <div className="flex h-full flex-col gap-3">
      <header className="flex shrink-0 items-end justify-between">
        <div>
          <h1 className="text-2xl font-extrabold">별 상점</h1>
          <p className="text-slate-500">모은 별로 무엇을 살까요?</p>
        </div>
        <p className="rounded-full bg-white px-4 py-2 font-extrabold text-amber-500 ring-1 ring-amber-200">
          ⭐ {balance}
        </p>
      </header>

      {/* 제목·잔액은 고정, 내가 산 것과 상품만 스크롤 */}
      <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-1 pb-1">
      {orders.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-bold">🎁 내가 산 것</h2>
          <ul className="flex flex-col gap-2 lg:grid lg:grid-cols-2">
            {orders.map((o) => (
              <li key={o.id} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-amber-200">
                <span className="text-3xl" aria-hidden>
                  {iconOf(o.productIcon)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{o.name}</span>
                  <span
                    className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-sm font-semibold ${STATUS[o.status].cls}`}
                  >
                    {statusLabel(o)}
                  </span>
                </span>
                {o.status === "preparing" && <CancelOrderButton id={o.id} name={o.name} price={o.price} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      {items.length === 0 && (
        <p className="rounded-2xl bg-white p-5 text-center text-slate-500 ring-1 ring-amber-200">
          엄마·아빠가 아직 상품을 올리지 않았어요.
        </p>
      )}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-4">
        {items.map((p) => (
          <ShopCard
            key={p.id}
            balance={balance}
            item={{
              id: p.id,
              name: p.name,
              price: p.price,
              icon: iconOf(p.icon),
              description: p.description,
              stock: p.stock,
            }}
          />
        ))}
      </ul>
      </div>
    </div>
  );
}
