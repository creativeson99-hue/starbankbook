import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getFamilyMembers } from "@/lib/queries";
import { AddMemberForm, ResetPinForm } from "@/components/FamilyForms";

export default async function FamilyPage() {
  const me = await requireRole("admin");
  const members = await getFamilyMembers(me.fid);
  const adminCount = members.filter((m) => m.role === "admin").length;
  const now = new Date();

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-8">
      <section>
        <h1 className="mb-3 text-lg font-bold">가족 구성원</h1>
        <ul className="flex flex-col gap-3 xl:grid xl:grid-cols-2">
          {members.map((m) => (
            <li key={m.id} className="rounded-xl p-4 ring-1 ring-slate-200">
              <div className="mb-2 flex items-center justify-between">
                <p className="font-semibold">
                  {m.nickname}
                  <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                    {m.role === "admin" ? "부모" : "아이"}
                  </span>
                  {m.lockedUntil && m.lockedUntil > now && (
                    <span className="ml-1 rounded-full bg-rose-100 px-2 py-0.5 text-xs text-rose-700">잠김</span>
                  )}
                </p>
                {m.role === "kid" && (
                  <Link href={`/admin/family/${m.id}`} className="font-bold text-amber-600">
                    ⭐ {m.balance} · 통장 ›
                  </Link>
                )}
              </div>
              {m.id !== me.uid && <ResetPinForm userId={m.id} />}
            </li>
          ))}
        </ul>
      </section>
      <section className="lg:sticky lg:top-8 lg:rounded-xl lg:bg-slate-50 lg:p-4">
        <h2 className="mb-1 text-lg font-bold">계정 추가</h2>
        <p className="mb-3 text-sm text-slate-500">
          부모 계정은 가족당 2명까지예요. 실명 대신 별명을 써 주세요.
        </p>
        <AddMemberForm canAddAdmin={adminCount < 2} />
      </section>
    </div>
  );
}
