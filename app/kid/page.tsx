import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getBalance } from "@/lib/queries";

export default async function KidHome() {
  const me = await requireRole("kid");
  const balance = await getBalance(me.uid);

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-amber-200">
        <p className="text-lg text-slate-500">내가 모은 별</p>
        <p className="mt-2 text-6xl font-extrabold text-amber-500">
          <span aria-hidden>⭐ </span>
          {balance.toLocaleString("ko-KR")}
        </p>
      </section>
      <div className="grid grid-cols-2 gap-4">
        <Link
          href="/kid/earn"
          className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-3xl bg-amber-400 text-xl font-bold text-white shadow-sm"
        >
          <span className="text-4xl" aria-hidden>
            🏅
          </span>
          별 받기
        </Link>
        <Link
          href="/kid/shop"
          className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-3xl bg-sky-400 text-xl font-bold text-white shadow-sm"
        >
          <span className="text-4xl" aria-hidden>
            🛍️
          </span>
          상점 가기
        </Link>
      </div>
    </div>
  );
}
