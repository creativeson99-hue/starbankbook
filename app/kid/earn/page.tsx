import { requireRole } from "@/lib/auth";
import { getMyEarnRequests, getRules } from "@/lib/queries";
import { PLACES } from "@/lib/catalog";
import { fmtDay } from "@/lib/format";
import { CancelRequestButton, RuleRequestCard } from "@/components/KidEarn";

export default async function KidEarnPage() {
  const me = await requireRole("kid");
  const [rules, requests] = await Promise.all([getRules(me.fid, true), getMyEarnRequests(me.uid)]);
  const pending = requests.filter((r) => r.status === "pending");
  const rejected = requests.filter((r) => r.status === "rejected");

  return (
    <div className="flex h-full flex-col gap-3">
      <header className="shrink-0">
        <h1 className="text-2xl font-extrabold">별 받기</h1>
        <p className="text-slate-500">해낸 일을 누르고 신청하세요!</p>
      </header>

      {/* 제목은 고정, 신청 목록과 규칙만 스크롤 */}
      <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-1 pb-1">
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start empty:hidden">
      {pending.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-bold">⏳ 엄마·아빠가 확인하고 있어요</h2>
          <ul className="flex flex-col gap-2">
            {pending.map((r) => (
              <li key={r.id} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-amber-200">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{r.titleSnapshot}</span>
                  <span className="text-sm text-slate-500">⭐ {r.starsSnapshot} · {fmtDay(r.createdAt)}</span>
                </span>
                <CancelRequestButton id={r.id} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {rejected.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-bold">💬 다시 확인해 주세요</h2>
          <ul className="flex flex-col gap-2">
            {rejected.map((r) => (
              <li key={r.id} className="rounded-2xl bg-rose-50 px-4 py-3 ring-1 ring-rose-200">
                <span className="block font-semibold">{r.titleSnapshot}</span>
                <span className="text-rose-800">{r.rejectReason}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      </div>

      {rules.length === 0 && (
        <p className="rounded-2xl bg-white p-5 text-center text-slate-500 ring-1 ring-amber-200">
          엄마·아빠가 아직 규칙을 만들지 않았어요.
        </p>
      )}
      {/* 가로 태블릿: 학교·학원·집을 세 칸으로 */}
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-3 lg:items-start lg:gap-5">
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
                <RuleRequestCard key={r.id} rule={{ id: r.id, title: r.title, stars: r.stars }} />
              ))}
            </ul>
          </section>
        );
      })}
      </div>
      </div>
    </div>
  );
}
