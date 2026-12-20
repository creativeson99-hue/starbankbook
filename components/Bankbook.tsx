import { dayKey, fmtDay, fmtStars, fmtTime, signed } from "@/lib/format";

type Tx = {
  id: string;
  type: "earn" | "spend" | "refund" | "adjust";
  amount: number;
  balanceAfter: number;
  memo: string | null;
  createdAt: Date;
};

const TYPE = {
  earn: { label: "받은 별", icon: "⭐" },
  spend: { label: "상점", icon: "🛍️" },
  refund: { label: "돌려받은 별", icon: "↩️" },
  adjust: { label: "조정", icon: "✏️" },
} as const;

/** 통장 내역: 날짜별로 묶고, 들어온 별/나간 별을 색으로 구분한다. */
export function Bankbook({ items, emptyText = "아직 통장 내역이 없어요." }: { items: Tx[]; emptyText?: string }) {
  if (items.length === 0)
    return <p className="rounded-2xl bg-white p-5 text-center text-slate-500 ring-1 ring-amber-200">{emptyText}</p>;

  const groups: { key: string; label: string; rows: Tx[] }[] = [];
  for (const t of items) {
    const key = dayKey(t.createdAt);
    const last = groups.at(-1);
    if (last?.key === key) last.rows.push(t);
    else groups.push({ key, label: fmtDay(t.createdAt), rows: [t] });
  }

  return (
    <div className="flex flex-col gap-4">
      {groups.map((g) => (
        <section key={g.key}>
          <h3 className="mb-1 px-1 text-sm font-semibold text-slate-500">{g.label}</h3>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-amber-200">
            {g.rows.map((t) => {
              const kind = TYPE[t.type];
              const plus = t.amount > 0;
              return (
                <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="text-2xl" aria-hidden>
                    {kind.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{t.memo ?? kind.label}</span>
                    <span className="text-sm text-slate-500">
                      {kind.label} · {fmtTime(t.createdAt)}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className={`block text-lg font-extrabold ${plus ? "text-amber-500" : "text-sky-600"}`}>
                      {signed(t.amount)}
                    </span>
                    <span className="text-xs text-slate-400">남은 별 {fmtStars(t.balanceAfter)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
