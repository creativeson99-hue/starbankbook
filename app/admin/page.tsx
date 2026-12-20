import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getFamilyMembers, getTodoCounts } from "@/lib/queries";

export default async function AdminHome() {
  const me = await requireRole("admin");
  const [members, todo] = await Promise.all([getFamilyMembers(me.fid), getTodoCounts(me.fid)]);
  const kids = members.filter((m) => m.role === "kid");

  return (
    <>
      <section>
        <h1 className="mb-3 text-lg font-bold">처리할 일</h1>
        <div className="grid grid-cols-2 gap-3">
          <TodoCard label="적립 승인 대기" n={todo.pendingEarns} />
          <TodoCard href="/admin/orders" label="선물 준비 중" n={todo.preparingOrders} />
        </div>
      </section>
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
              <li key={k.id} className="flex items-center justify-between px-4 py-3">
                <span className="font-semibold">{k.nickname}</span>
                <span className="font-bold text-amber-600">⭐ {k.balance.toLocaleString("ko-KR")}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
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
