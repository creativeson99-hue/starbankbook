import { requireRole } from "@/lib/auth";
import { getBalance, getProducts } from "@/lib/queries";
import { iconOf } from "@/lib/catalog";

export default async function KidShopPage() {
  const me = await requireRole("kid");
  const [items, balance] = await Promise.all([getProducts(me.fid, true), getBalance(me.uid)]);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-extrabold">별 상점</h1>
          <p className="text-slate-500">모은 별로 무엇을 살까요?</p>
        </div>
        <p className="rounded-full bg-white px-4 py-2 font-extrabold text-amber-500 ring-1 ring-amber-200">
          ⭐ {balance}
        </p>
      </header>
      {items.length === 0 && (
        <p className="rounded-2xl bg-white p-5 text-center text-slate-500 ring-1 ring-amber-200">
          엄마·아빠가 아직 상품을 올리지 않았어요.
        </p>
      )}
      <ul className="grid grid-cols-2 gap-3">
        {items.map((p) => {
          const soldOut = p.stock === 0;
          const need = p.price - balance;
          return (
            <li
              key={p.id}
              className={`flex flex-col items-center gap-1 rounded-3xl bg-white p-4 text-center shadow-sm ring-1 ring-amber-200 ${
                soldOut ? "opacity-50" : ""
              }`}
            >
              <span className="text-5xl" aria-hidden>
                {iconOf(p.icon)}
              </span>
              <span className="font-bold leading-snug">{p.name}</span>
              {p.description && <span className="text-sm text-slate-500">{p.description}</span>}
              <span className="mt-1 text-lg font-extrabold text-amber-500">⭐ {p.price}</span>
              <span className="text-sm font-semibold">
                {soldOut ? (
                  <span className="text-rose-600">품절</span>
                ) : need > 0 ? (
                  <span className="text-slate-500">별 {need}개 더 모으면 살 수 있어요</span>
                ) : (
                  <span className="text-emerald-600">살 수 있어요!</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="rounded-2xl bg-amber-100 p-4 text-center text-amber-900">🚧 &ldquo;사기&rdquo; 버튼은 곧 생겨요.</p>
    </div>
  );
}
