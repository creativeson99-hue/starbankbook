import { requireRole } from "@/lib/auth";
import { getRules } from "@/lib/queries";
import { PLACES } from "@/lib/catalog";

export default async function KidEarnPage() {
  const me = await requireRole("kid");
  const rules = await getRules(me.fid, true);

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-extrabold">별 받는 방법</h1>
        <p className="text-slate-500">이걸 해내면 별을 받을 수 있어요!</p>
      </header>
      {rules.length === 0 && (
        <p className="rounded-2xl bg-white p-5 text-center text-slate-500 ring-1 ring-amber-200">
          엄마·아빠가 아직 규칙을 만들지 않았어요.
        </p>
      )}
      {PLACES.map((place) => {
        const list = rules.filter((r) => r.place === place.key);
        if (!list.length) return null;
        return (
          <section key={place.key}>
            <h2 className="mb-2 text-lg font-bold">
              <span aria-hidden>{place.icon} </span>
              {place.label}
            </h2>
            <ul className="flex flex-col gap-2">
              {list.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-4 shadow-sm ring-1 ring-amber-200"
                >
                  <span className="font-semibold">{r.title}</span>
                  <span className="shrink-0 text-lg font-extrabold text-amber-500">⭐ {r.stars}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <p className="rounded-2xl bg-amber-100 p-4 text-center text-amber-900">
        🚧 &ldquo;별 받기 신청&rdquo; 버튼은 곧 생겨요.
      </p>
    </div>
  );
}
