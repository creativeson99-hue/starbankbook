"use client";

import { useState, useTransition } from "react";
import { buy, cancelOrder, deliverOrder, rejectOrder } from "@/app/actions/shop";
import { FormMessage } from "./ui";
import type { FormState } from "@/lib/validation";

type Item = { id: string; name: string; price: number; icon: string; description: string | null; stock: number | null };

/** 아이 상점 카드: 살 수 있으면 "사기" → 확인 창 → 구매 */
export function ShopCard({ item, balance }: { item: Item; balance: number }) {
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<FormState>();
  const [pending, start] = useTransition();
  const soldOut = item.stock === 0;
  const need = item.price - balance;

  return (
    <li
      className={`flex flex-col items-center gap-1 rounded-3xl bg-white p-4 text-center shadow-sm ring-1 ring-amber-200 ${
        soldOut ? "opacity-50" : ""
      }`}
    >
      <span className="text-5xl" aria-hidden>
        {item.icon}
      </span>
      <span className="font-bold leading-snug">{item.name}</span>
      {item.description && <span className="text-sm text-slate-500">{item.description}</span>}
      <span className="mt-1 text-lg font-extrabold text-amber-500">⭐ {item.price}</span>
      {item.stock !== null && item.stock > 0 && <span className="text-xs text-slate-400">{item.stock}개 남음</span>}
      {soldOut ? (
        <span className="mt-1 text-sm font-semibold text-rose-600">품절</span>
      ) : need > 0 ? (
        <span className="mt-1 text-sm text-slate-500">별 {need}개 더 모으면 살 수 있어요</span>
      ) : (
        <button
          type="button"
          onClick={() => {
            setResult(undefined);
            setConfirming(true);
          }}
          className="mt-2 min-h-12 w-full rounded-2xl bg-sky-500 text-lg font-extrabold text-white active:scale-[0.98]"
        >
          사기
        </button>
      )}
      {result?.error && <p className="mt-1 text-sm text-rose-600">{result.error}</p>}

      {confirming && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="구매 확인"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 sm:items-center"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-xl">
            {result?.ok ? (
              <>
                <p className="text-6xl" aria-hidden>
                  🎁
                </p>
                <p className="mt-2 text-xl font-extrabold">{result.ok}</p>
                <button
                  type="button"
                  autoFocus
                  onClick={() => setConfirming(false)}
                  className="mt-5 min-h-14 w-full rounded-2xl bg-amber-500 text-xl font-extrabold text-white"
                >
                  좋아요!
                </button>
              </>
            ) : (
              <>
                <p className="text-6xl" aria-hidden>
                  {item.icon}
                </p>
                <p className="mt-2 text-xl font-extrabold">
                  별 {item.price}개로
                  <br />
                  {item.name}을(를) 살까요?
                </p>
                <p className="mt-1 text-slate-500">
                  사고 나면 별이 {balance - item.price}개 남아요.
                </p>
                <FormMessage state={result} />
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirming(false)}
                    className="min-h-14 rounded-2xl bg-slate-100 text-lg font-bold"
                  >
                    안 살래요
                  </button>
                  <button
                    type="button"
                    autoFocus
                    disabled={pending}
                    onClick={() => start(async () => setResult(await buy(item.id)))}
                    className="min-h-14 rounded-2xl bg-sky-500 text-lg font-extrabold text-white disabled:opacity-60"
                  >
                    {pending ? "…" : "살래요!"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

/** 부모 주문 처리: 전달 완료 / 거절(별 환불) */
export function OrderActions({ id, name, price }: { id: string; name: string; price: number }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<FormState>();
  return (
    <div className="mt-3 flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (window.confirm(`"${name}" 주문을 거절하고 별 ${price}개를 돌려줄까요?`))
              start(async () => setResult(await rejectOrder(id)));
          }}
          className="min-h-11 rounded-xl bg-slate-100 font-semibold text-slate-700 disabled:opacity-50"
        >
          거절 · 환불
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => start(async () => setResult(await deliverOrder(id)))}
          className="min-h-11 rounded-xl bg-emerald-600 font-bold text-white disabled:opacity-50"
        >
          {pending ? "…" : "전달 완료"}
        </button>
      </div>
      <FormMessage state={result} />
    </div>
  );
}

/** 아이: 선물 준비 중인 주문 취소 (별·재고 환불) */
export function CancelOrderButton({ id, name, price }: { id: string; name: string; price: number }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<FormState>();
  return (
    <span className="flex shrink-0 flex-col items-end">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (window.confirm(`"${name}" 사기를 취소할까요?\n별 ${price}개를 돌려받아요.`))
            start(async () => setResult(await cancelOrder(id)));
        }}
        className="min-h-10 rounded-full bg-slate-100 px-3 text-sm font-semibold text-slate-600 disabled:opacity-50"
      >
        {pending ? "…" : "취소"}
      </button>
      {result?.error && <span className="mt-1 max-w-40 text-right text-xs text-rose-600">{result.error}</span>}
    </span>
  );
}
