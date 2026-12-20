import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getKid, getRules, getTransactions } from "@/lib/queries";
import { Bankbook } from "@/components/Bankbook";
import { AdjustForm, DirectEarnForm } from "@/components/AdminEarn";

export default async function KidAccountPage({ params }: PageProps<"/admin/family/[kidId]">) {
  const me = await requireRole("admin");
  const { kidId } = await params;
  const kid = await getKid(kidId, me.fid);
  if (!kid) notFound();
  const [rules, txs] = await Promise.all([getRules(me.fid, true), getTransactions(kid.id)]);

  return (
    // 가로 태블릿: 왼쪽 잔액·별 주기·조정, 오른쪽 통장 내역
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-8">
      <div className="flex flex-col gap-6 lg:sticky lg:top-8">
        <Link href="/admin/family" className="text-sm text-slate-500">
          ‹ 가족
        </Link>
        <section className="rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200">
          <p className="text-slate-600">{kid.nickname}의 통장</p>
          <p className="text-3xl font-extrabold text-amber-600">⭐ {kid.balance.toLocaleString("ko-KR")}</p>
        </section>
        <section>
          <h2 className="mb-2 font-bold">바로 별 주기</h2>
          <p className="mb-2 text-sm text-slate-500">아이가 신청하지 않아도 바로 넣어요.</p>
          <DirectEarnForm kidId={kid.id} rules={rules.map((r) => ({ id: r.id, title: r.title, stars: r.stars }))} />
        </section>
        <section>
          <h2 className="mb-2 font-bold">별 조정</h2>
          <p className="mb-2 text-sm text-slate-500">잘못 준 별을 바로잡아요. 내역에 이유와 함께 남아요.</p>
          <AdjustForm kidId={kid.id} />
        </section>
      </div>
      <section>
        <h2 className="mb-2 font-bold">통장 내역</h2>
        <Bankbook items={txs} />
      </section>
    </div>
  );
}
