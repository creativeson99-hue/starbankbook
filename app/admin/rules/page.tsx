import { requireRole } from "@/lib/auth";
import { getRules } from "@/lib/queries";
import { placeOf } from "@/lib/catalog";
import { RuleForm } from "@/components/CatalogForms";
import { ActiveToggle, StarterButton } from "@/components/CatalogButtons";

export default async function RulesPage() {
  const me = await requireRole("admin");
  const rules = await getRules(me.fid);

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-8">
      <section>
        <h1 className="text-lg font-bold">적립 규칙</h1>
        <p className="mb-3 text-sm text-slate-500">
          아이가 무엇을 하면 별을 몇 개 받는지 정해요. 쓰지 않는 규칙은 지우지 말고 꺼 두세요. 지난 내역에 이름이
          남아요.
        </p>
        {rules.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-xl bg-slate-50 p-4">
            <p className="text-slate-600">아직 규칙이 없어요. 예시로 시작하거나 아래에서 직접 만들어 주세요.</p>
            <StarterButton kind="rule" />
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {rules.map((r) => {
              const place = placeOf(r.place);
              return (
                <li key={r.id} className={`rounded-xl ring-1 ring-slate-200 ${r.isActive ? "" : "bg-slate-50"}`}>
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center gap-3 p-3">
                      <span className="text-2xl" aria-hidden>
                        {place.icon}
                      </span>
                      <span className="flex-1">
                        <span className={`block font-semibold ${r.isActive ? "" : "text-slate-400 line-through"}`}>
                          {r.title}
                        </span>
                        <span className="text-sm text-slate-500">
                          {place.label} · <b className="text-amber-600">별 {r.stars}개</b>
                        </span>
                      </span>
                      <span className="text-sm text-slate-400 group-open:hidden">수정</span>
                    </summary>
                    <div className="flex flex-col gap-3 border-t border-slate-100 p-3">
                      <RuleForm rule={r} submitLabel="저장" />
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-500">아이 화면에 보이기</span>
                        <ActiveToggle kind="rule" id={r.id} active={r.isActive} />
                      </div>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <section className="rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200 lg:sticky lg:top-8">
        <h2 className="mb-3 font-bold">새 규칙 만들기</h2>
        <RuleForm />
      </section>
    </div>
  );
}
