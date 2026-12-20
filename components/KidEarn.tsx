"use client";

import { useActionState, useState, useSyncExternalStore, useTransition } from "react";
import { cancelEarn, markCelebrated, requestEarn } from "@/app/actions/earn";
import { FormMessage } from "./ui";
import type { FormState } from "@/lib/validation";

const noopSubscribe = () => () => {};

/** 규칙 카드: 누르면 메모 칸과 신청 버튼이 열린다. 신청하면 완료 메시지를 보여 주고 닫힌다. */
export function RuleRequestCard({ rule }: { rule: { id: string; title: string; stars: number } }) {
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0);
  const close = () => {
    setOpen(false);
    setRound((r) => r + 1); // 다시 열면 빈 폼부터
  };

  return (
    <li className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-amber-200">
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left"
      >
        <span className="font-semibold">{rule.title}</span>
        <span className="shrink-0 text-lg font-extrabold text-amber-500">⭐ {rule.stars}</span>
      </button>
      {open && <RequestForm key={round} rule={rule} onDone={close} />}
    </li>
  );
}

function RequestForm({ rule, onDone }: { rule: { id: string; stars: number }; onDone: () => void }) {
  const [state, action, pending] = useActionState(requestEarn, undefined);

  if (state?.ok)
    return (
      <div className="flex flex-col gap-3 border-t border-amber-100 bg-emerald-50 p-4 text-center">
        <p className="text-lg font-bold text-emerald-800">
          <span aria-hidden>📨 </span>
          {state.ok}
        </p>
        <button type="button" onClick={onDone} className="min-h-12 rounded-2xl bg-white font-bold ring-1 ring-emerald-200">
          닫기
        </button>
      </div>
    );

  return (
    <form action={action} className="flex flex-col gap-3 border-t border-amber-100 bg-amber-50 p-4">
      <input type="hidden" name="ruleId" value={rule.id} />
      <label className="flex flex-col gap-1">
        <span className="text-sm text-slate-600">엄마·아빠에게 한마디 (안 써도 돼요)</span>
        <input
          name="memo"
          maxLength={50}
          placeholder="예: 단어 20개 다 맞았어요!"
          className="min-h-12 rounded-xl border border-amber-300 bg-white px-4 text-lg outline-none focus:ring-2 focus:ring-amber-300"
        />
      </label>
      <FormMessage state={state} />
      <button
        type="submit"
        disabled={pending}
        className="min-h-14 rounded-2xl bg-amber-500 text-xl font-extrabold text-white shadow-sm active:scale-[0.98] disabled:opacity-60"
      >
        {pending ? "보내는 중…" : `별 ${rule.stars}개 신청하기`}
      </button>
    </form>
  );
}

export function CancelRequestButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<FormState>();
  return (
    <span className="flex flex-col items-end">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (window.confirm("이 신청을 취소할까요?")) start(async () => setMsg(await cancelEarn(id)));
        }}
        className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-600 disabled:opacity-50"
      >
        {pending ? "…" : "취소"}
      </button>
      {msg?.error && <span className="mt-1 text-xs text-rose-600">{msg.error}</span>}
    </span>
  );
}

/**
 * 새로 들어온 별을 한 번 축하한다. 닫으면 아이 계정에 기록해 다른 기기에서도 다시 뜨지 않는다.
 * 같은 방문 안에서 화면이 다시 그려져도(탭 이동 후 돌아오기 등) 다시 열리지 않게 이 브라우저에도 기억한다.
 */
export function Celebration({ items }: { items: { id: string; amount: number; memo: string | null }[] }) {
  const lastId = items.at(-1)?.id;
  const [dismissed, setDismissed] = useState(false);
  // 이 브라우저에서 이미 닫은 축하인지 (서버 렌더에서는 알 수 없으므로 null)
  const seenHere = useSyncExternalStore(
    noopSubscribe,
    () => {
      try {
        return sessionStorage.getItem("rb_celebrated");
      } catch {
        return null;
      }
    },
    () => null,
  );
  const open = !!lastId && !dismissed && seenHere !== lastId;

  if (!open) return null;
  const total = items.reduce((s, i) => s + i.amount, 0);
  const close = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem("rb_celebrated", lastId!);
    } catch {}
    void markCelebrated(lastId!);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="별이 들어왔어요"
      className="fixed inset-0 z-50 flex items-center justify-center bg-amber-900/40 p-6"
      onClick={close}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        {Array.from({ length: 18 }, (_, i) => (
          <span
            key={i}
            className="rb-star absolute text-3xl"
            style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 0.15}s` }}
          >
            ⭐
          </span>
        ))}
      </div>
      <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-xl">
        <p className="text-6xl" aria-hidden>
          🎉
        </p>
        <p className="mt-2 text-2xl font-extrabold">별 {total}개가 들어왔어요!</p>
        <ul className="mt-3 flex flex-col gap-1 text-slate-600">
          {items.slice(0, 5).map((i, n) => (
            <li key={n}>
              {i.memo} <b className="text-amber-500">+{i.amount}</b>
            </li>
          ))}
          {items.length > 5 && <li>그 밖에 {items.length - 5}개 더</li>}
        </ul>
        <button
          type="button"
          onClick={close}
          className="mt-5 min-h-14 w-full rounded-2xl bg-amber-500 text-xl font-extrabold text-white"
          autoFocus
        >
          좋아요!
        </button>
      </div>
    </div>
  );
}
