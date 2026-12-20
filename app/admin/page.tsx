import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getFamilyMembers, getFamilyOrders, getPendingEarns, getRules, getTodoCounts } from "@/lib/queries";
import { iconOf } from "@/lib/catalog";
import { OrderActions } from "@/components/Shop";
import { fmtDay, fmtTime } from "@/lib/format";
import { DirectEarnForm, PendingEarnItem } from "@/components/AdminEarn";

export default async function AdminHome() {
  const me = await requireRole("admin");
  const [members, todo, pending, gifts, rules] = await Promise.all([
    getFamilyMembers(me.fid),
    getTodoCounts(me.fid),
    getPendingEarns(me.fid),
    getFamilyOrders(me.fid, "preparing", 5),
    getRules(me.fid, true),
  ]);
  const kids = members.filter((m) => m.role === "kid");

  return (
    <>
      <section>
        <h1 className="mb-3 text-lg font-bold">처리할 일</h1>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <TodoCard href="#earn-requests" label="적립 승인 대기" n={todo.pendingEarns} />
          <TodoCard href="/admin/orders" label="선물 준비 중" n={todo.preparingOrders} />
        </div>
      </section>
      {/* 가로 태블릿: 왼쪽 적립 신청, 오른쪽 선물·잔액 */}
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
        <div className="flex flex-col gap-6">
          {pending.length === 0 && gifts.length === 0 && (
            <p className="rounded-xl bg-emerald-50 p-4 text-emerald-800">지금 처리할 일이 없어요. 👍</p>
          )}
          {pending.length > 0 && (
            <section id="earn-requests">
              <h2 className="mb-3 text-lg font-bold">적립 신청 ({pending.length})</h2>
              <ul className="flex flex-col gap-3">
                {pending.map((p) => (
                  <PendingEarnItem
                    key={p.id}
                    item={{
                      id: p.id,
                      kidName: p.kidName,
                      title: p.title,
                      stars: p.stars,
                      memo: p.memo,
                      when: `${fmtDay(p.createdAt)} ${fmtTime(p.createdAt)}`,
                    }}
                  />
                ))}
              </ul>
            </section>
          )}
        </div>
        <div className="flex flex-col gap-6">
          {gifts.length > 0 && (
            <section>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-lg font-bold">준비할 선물 ({todo.preparingOrders})</h2>
                {todo.preparingOrders > gifts.length && (
                  <Link href="/admin/orders" className="text-sm text-amber-700">
                    모두 보기 ›
                  </Link>
                )}
              </div>
              <ul className="flex flex-col gap-3">
                {gifts.map((o) => (
                  <li key={o.id} className="rounded-xl p-4 ring-1 ring-slate-200">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl" aria-hidden>
                        {iconOf(o.productIcon)}
                      </span>
                      <span className="min-w-0 flex-1 font-semibold">
                        {o.kidName} · {o.name}
                      </span>
                      <span className="shrink-0 font-extrabold text-amber-600">⭐ {o.price}</span>
                    </div>
                    <OrderActions id={o.id} name={o.name} price={o.price} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {kids.length > 0 && (
            <section className="rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200">
              <h2 className="text-lg font-bold">바로 별 주기</h2>
              <p className="mb-3 text-sm text-slate-500">아이가 신청하지 않아도 바로 통장에 넣어요.</p>
              <DirectEarnForm
                kids={kids.map((k) => ({ id: k.id, nickname: k.nickname }))}
                rules={rules.map((r) => ({ id: r.id, title: r.title, stars: r.stars }))}
              />
            </section>
          )}
          <section>
            <h2 className="mb-3 text-lg font-bold">아이별 별 잔액</h2>
            {kids.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-slate-600">
                아직 아이 계정이 없어요.{" "}
                <Link href="/admin/family" className="font-semibold text-amber-600 underline">
                  아이 계정 만들기
                </Link>
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
                {kids.map((k) => (
                  <li key={k.id}>
                    <Link href={`/admin/family/${k.id}`} className="flex items-center justify-between px-4 py-3">
                      <span className="font-semibold">{k.nickname}</span>
                      <span className="font-bold text-amber-600">
                        ⭐ {k.balance.toLocaleString("ko-KR")} <span className="text-slate-400">›</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

function TodoCard({ href, label, n }: { href?: string; label: string; n: number }) {
  const body = (
    <>
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-1 text-3xl font-extrabold text-amber-600">{n}</p>
    </>
  );
  const cls = "rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200";
  // 적립 승인은 3주차에 이 화면 안에서 바로 처리하도록 붙인다.
  return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}
