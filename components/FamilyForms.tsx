"use client";

import { useActionState } from "react";
import { addMember, resetPin } from "@/app/actions/family";
import { FormMessage, SubmitButton, inputClass } from "./ui";

export function AddMemberForm({ canAddAdmin }: { canAddAdmin: boolean }) {
  const [state, action] = useActionState(addMember, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="flex gap-4">
        <label className="flex items-center gap-2 text-base">
          <input type="radio" name="role" value="kid" defaultChecked /> 아이
        </label>
        <label className={`flex items-center gap-2 text-base ${canAddAdmin ? "" : "opacity-40"}`}>
          <input type="radio" name="role" value="admin" disabled={!canAddAdmin} /> 부모
        </label>
      </div>
      <input name="nickname" placeholder="닉네임 (2~12자)" required maxLength={12} className={inputClass} />
      <input
        name="pin"
        placeholder="비밀번호 숫자 4자리"
        inputMode="numeric"
        pattern="\d{4}"
        maxLength={4}
        required
        className={inputClass}
      />
      <FormMessage state={state} />
      <SubmitButton>계정 만들기</SubmitButton>
    </form>
  );
}

export function ResetPinForm({ userId }: { userId: string }) {
  const [state, action] = useActionState(resetPin, undefined);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="userId" value={userId} />
      <div className="flex gap-2">
        <input
          name="pin"
          placeholder="새 숫자 4자리"
          inputMode="numeric"
          pattern="\d{4}"
          maxLength={4}
          required
          className={`${inputClass} min-h-10 text-base`}
        />
        <SubmitButton className="min-h-10 shrink-0 px-4 text-base">변경</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
