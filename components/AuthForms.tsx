"use client";

import { useActionState } from "react";
import { login, signup } from "@/app/actions/auth";
import { PinPad } from "./PinPad";
import { FormMessage, SubmitButton, inputClass } from "./ui";

export function LoginForm() {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="flex w-full max-w-sm flex-col gap-5">
      <label className="flex flex-col gap-2">
        <span className="text-lg font-semibold text-slate-600">닉네임</span>
        <input name="nickname" autoComplete="username" autoCapitalize="off" required className={inputClass} />
      </label>
      <PinPad />
      <FormMessage state={state} />
      <SubmitButton>들어가기</SubmitButton>
    </form>
  );
}

export function SignupForm() {
  const [state, action] = useActionState(signup, undefined);
  return (
    <form action={action} className="flex w-full max-w-sm flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-slate-600">가입 코드</span>
        <input name="code" required className={inputClass} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-slate-600">닉네임 (부모)</span>
        <input name="nickname" required maxLength={12} className={inputClass} />
        <span className="text-sm text-slate-500">한글·영문·숫자 2~12자. 실명은 쓰지 말아 주세요.</span>
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-slate-600">비밀번호 (숫자 4자리)</span>
        <input name="pin" inputMode="numeric" pattern="\d{4}" maxLength={4} type="password" required className={inputClass} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-semibold text-slate-600">비밀번호 확인</span>
        <input name="pinConfirm" inputMode="numeric" pattern="\d{4}" maxLength={4} type="password" required className={inputClass} />
      </label>
      <FormMessage state={state} />
      <SubmitButton>가족 만들기</SubmitButton>
    </form>
  );
}
