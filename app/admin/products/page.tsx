import { requireRole } from "@/lib/auth";
import { getProducts } from "@/lib/queries";
import { iconOf } from "@/lib/catalog";
import { ProductForm } from "@/components/CatalogForms";
import { ActiveToggle, DeleteProductButton, StarterButton } from "@/components/CatalogButtons";

export default async function ProductsPage() {
  const me = await requireRole("admin");
  const items = await getProducts(me.fid);

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-8">
      <section>
        <h1 className="text-lg font-bold">상점 상품</h1>
        <p className="mb-3 text-sm text-slate-500">
          아이가 별로 살 수 있는 상품이에요. 아이가 사면 실제 물건이나 약속을 챙겨 주세요. 수량을 비워 두면 무제한이에요.
        </p>
        {items.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-xl bg-slate-50 p-4">
            <p className="text-slate-600">아직 상품이 없어요. 예시로 시작하거나 아래에서 직접 올려 주세요.</p>
            <StarterButton kind="product" />
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {items.map((p) => (
              <li key={p.id} className={`rounded-xl ring-1 ring-slate-200 ${p.isActive ? "" : "bg-slate-50"}`}>
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-3 p-3">
                    <span className="text-3xl" aria-hidden>
                      {iconOf(p.icon)}
                    </span>
                    <span className="flex-1">
                      <span className={`block font-semibold ${p.isActive ? "" : "text-slate-400 line-through"}`}>
                        {p.name}
                      </span>
                      <span className="text-sm text-slate-500">
                        <b className="text-amber-600">별 {p.price}개</b> ·{" "}
                        {p.stock === null ? "무제한" : p.stock === 0 ? <b className="text-rose-600">품절</b> : `${p.stock}개 남음`}
                      </span>
                    </span>
                    <span className="text-sm text-slate-400 group-open:hidden">수정</span>
                  </summary>
                  <div className="flex flex-col gap-3 border-t border-slate-100 p-3">
                    <ProductForm product={p} submitLabel="저장" />
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-500">상점에 보이기</span>
                      <ActiveToggle kind="product" id={p.id} active={p.isActive} />
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-sm text-slate-500">
                        잠깐 내리려면 &ldquo;판매 중지&rdquo;, 다시 안 팔 거면 삭제
                      </span>
                      <DeleteProductButton id={p.id} name={p.name} />
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200 lg:sticky lg:top-8">
        <h2 className="mb-3 font-bold">새 상품 올리기</h2>
        <ProductForm />
      </section>
    </div>
  );
}
