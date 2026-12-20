"use client";

import { useState, useTransition } from "react";
import {
  deleteProduct,
  loadStarterProducts,
  loadStarterRules,
  setProductActive,
  setRuleActive,
} from "@/app/actions/catalog";

/** 사용 중/사용 안 함 전환. 지우지 않고 꺼서 지난 내역에 이름이 남게 한다. */
export function ActiveToggle({ kind, id, active }: { kind: "rule" | "product"; id: string; active: boolean }) {
  const [pending, start] = useTransition();
  const run = kind === "rule" ? setRuleActive : setProductActive;
  const onLabel = kind === "rule" ? "사용 중" : "판매 중";
  const offLabel = kind === "rule" ? "사용 안 함" : "판매 중지";
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => run(id, !active))}
      aria-pressed={active}
      className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold disabled:opacity-50 ${
        active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
      }`}
    >
      {pending ? "…" : active ? onLabel : offLabel}
    </button>
  );
}

export function StarterButton({ kind }: { kind: "rule" | "product" }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => (kind === "rule" ? loadStarterRules() : loadStarterProducts()))}
      className="rounded-xl bg-amber-100 px-4 py-3 font-semibold text-amber-800 disabled:opacity-50"
    >
      {pending ? "불러오는 중…" : kind === "rule" ? "예시 규칙 불러오기" : "예시 상품 불러오기"}
    </button>
  );
}

/** 상품 삭제(확인 창). 이미 들어온 주문과 아이 통장 기록은 그대로 남는다. */
export function DeleteProductButton({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <span className="flex flex-col items-end">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (window.confirm(`"${name}"을(를) 삭제할까요?\n상점에서 사라지고 되돌릴 수 없어요.\n이미 산 주문과 통장 기록은 남아요.`))
            start(async () => setError((await deleteProduct(id))?.error));
        }}
        className="rounded-full px-3 py-1.5 text-sm font-semibold text-rose-600 ring-1 ring-rose-200 disabled:opacity-50"
      >
        {pending ? "…" : "삭제"}
      </button>
      {error && <span className="mt-1 text-xs text-rose-600">{error}</span>}
    </span>
  );
}
