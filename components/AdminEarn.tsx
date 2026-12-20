"use client";

import { useActionState, useState, useTransition } from "react";
import { adjustStars, approveEarn, directEarn, rejectEarn } from "@/app/actions/earn";
import { FormMessage, SubmitButton, inputClass } from "./ui";
import type { FormState } from "@/lib/validation";

const REASONS = ["시험지를 보여주세요", "아직 다 안 끝났어요", "규칙과 달라요", "이미 받은 별이에요"];
const small = `${inputClass} min-h-11 text-base`;

type Pending = { id: string; kidName: string; title: string; stars: number; memo: string | null; when: string };

/** 승인 대기 한 건: 승인 버튼 + 거절(사유 필수) */
export function PendingEarnItem({ item }: { item: Pending }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<FormState>();
  const [approving, start] = useTransition();
  const [rejectState, rejectAction] = useActionState(rejectEarn, undefined);
  const result = msg ?? rejectState;

  return (
    <li className="rounded-xl p-4 ring-1 ring-slate-200">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">
            {item.kidName} · {item.title}
          </p>
          <p className="text-sm text-slate-500">{item.when}</p>
          {item.memo && <p className="mt-1 rounded-lg bg-slate-50 px-3 py-2 text-sm">“{item.memo}”</p>}
        </div>
        <span className="shrink-0 font-extrabold text-amber-600">⭐ {item.stars}</span>
      </div>
      {!rejecting ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setRejecting(true)}
            className="min-h-11 rounded-xl bg-slate-100 font-semibold text-slate-700"
          >
            거절
          </button>
          <button
            type="button"
            disabled={approving}
            onClick={() => start(async () => setMsg(await approveEarn(item.id)))}
            className="min-h-11 rounded-xl bg-amber-500 font-bold text-white disabled:opacity-60"
          >
            {approving ? "…" : `승인 (+${item.stars})`}
          </button>
        </div>
      ) : (
        <form action={rejectAction} className="mt-3 flex flex-col gap-2">
          <input type="hidden" name="requestId" value={item.id} />
          <div className="flex flex-wrap gap-1.5">
            {REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className={`rounded-full px-3 py-1.5 text-sm ${reason === r ? "bg-slate-800 text-white" : "bg-slate-100"}`}
              >
                {r}
              </button>
            ))}
          </div>
          <input
            name="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={50}
            required
            placeholder="아이에게 보일 거절 사유"
            className={small}
          />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setRejecting(false)} className="min-h-11 rounded-xl bg-slate-100">
              돌아가기
            </button>
            <SubmitButton className="min-h-11 bg-slate-700 text-base">거절하기</SubmitButton>
          </div>
        </form>
      )}
      <div className="mt-2">
        <FormMessage state={result} />
      </div>
    </li>
  );
}

/**
 * 신청 없이 바로 적립: 규칙을 고르거나 직접 입력.
 * kidId를 주면 그 아이에게, kids를 주면 아이를 고르게 한다(관리자 홈).
 */
export function DirectEarnForm({
  kidId,
  kids,
  rules,
}: {
  kidId?: string;
  kids?: { id: string; nickname: string }[];
  rules: { id: string; title: string; stars: number }[];
}) {
  const [state, action] = useActionState(directEarn, undefined);
  const [ruleId, setRuleId] = useState(rules[0]?.id ?? "");
  const [who, setWho] = useState(kidId ?? kids?.[0]?.id ?? "");
  return (
    <form action={action} className="flex flex-col gap-2" key={state?.ok}>
      <input type="hidden" name="kidId" value={who} />
      {kids && kids.length > 1 && (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="누구에게">
          {kids.map((k) => (
            <button
              key={k.id}
              type="button"
              role="radio"
              aria-checked={who === k.id}
              onClick={() => setWho(k.id)}
              className={`min-h-11 rounded-full px-4 font-semibold ${
                who === k.id ? "bg-amber-500 text-white" : "bg-slate-100 text-slate-700"
              }`}
            >
              {k.nickname}
            </button>
          ))}
        </div>
      )}
      <select
        name="ruleId"
        value={ruleId}
        onChange={(e) => setRuleId(e.target.value)}
        aria-label="무엇을 해서"
        className={small}
      >
        {rules.map((r) => (
          <option key={r.id} value={r.id}>
            {r.title} (별 {r.stars})
          </option>
        ))}
        <option value="">직접 입력</option>
      </select>
      {ruleId === "" && (
        <div className="grid grid-cols-[1fr_6rem] gap-2">
          <input name="title" placeholder="무엇을 해서?" maxLength={30} required className={small} />
          <input name="stars" type="number" min={1} max={1000} placeholder="별" required className={small} />
        </div>
      )}
      <FormMessage state={state} />
      <SubmitButton className="min-h-11 text-base">
        {kids && kids.length > 1 ? `${kids.find((k) => k.id === who)?.nickname ?? ""}에게 별 주기` : "별 주기"}
      </SubmitButton>
    </form>
  );
}

/** 잘못 준 별 바로잡기 */
export function AdjustForm({ kidId }: { kidId: string }) {
  const [state, action] = useActionState(adjustStars, undefined);
  return (
    <form action={action} className="flex flex-col gap-2" key={state?.ok}>
      <input type="hidden" name="kidId" value={kidId} />
      <div className="grid grid-cols-[7rem_1fr] gap-2">
        <select name="direction" defaultValue="minus" className={small}>
          <option value="minus">− 빼기</option>
          <option value="plus">+ 더하기</option>
        </select>
        <input name="amount" type="number" min={1} max={10000} placeholder="별 개수" required className={small} />
      </div>
      <input name="memo" placeholder="이유 (예: 같은 시험 두 번 적립)" maxLength={50} required className={small} />
      <FormMessage state={state} />
      <SubmitButton className="min-h-11 bg-slate-700 text-base">조정하기</SubmitButton>
    </form>
  );
}
