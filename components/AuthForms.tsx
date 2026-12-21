"use client";

import { useActionState, useRef, useState } from "react";
import { login, signup } from "@/app/actions/auth";
import { PinPad, type PinPadHandle } from "./PinPad";
import { FormMessage, SubmitButton, inputClass } from "./ui";
import type { FormState } from "@/lib/validation";

export function LoginForm() {
  const pad = useRef<PinPadHandle>(null);
  // 로그인에 실패하면 키패드를 비워 다시 누르게 한다. 성공하면 서버가 다른 화면으로 보낸다.
  const [state, action] = useActionState(async (prev: FormState, form: FormData) => {
    const result = await login(prev, form);
    if (result?.error) pad.current?.clear();
    return result;
  }, undefined);
  // 제출 뒤 폼이 초기화돼도 닉네임과 자동 로그인 체크가 남도록 직접 들고 있는다.
  const [nickname, setNickname] = useState("");
  const [remember, setRemember] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={action}
      className="flex w-full max-w-sm flex-col gap-4 [@media(max-height:720px)]:gap-3"
    >
      <label className="flex flex-col gap-2 [@media(max-height:720px)]:gap-1">
        <span className="text-lg font-semibold text-slate-600 [@media(max-height:720px)]:text-base">닉네임</span>
        <input
          name="nickname"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          autoComplete="username"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          required
          className={inputClass}
          onKeyDown={(e) => {
            // 키보드의 이동·다음·엔터: 로그인하지 않고 비밀번호 키패드로 넘어간다.
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur(); // 화면 키보드 닫기
              pad.current?.focus();
            }
          }}
        />
      </label>
      <PinPad ref={pad} onComplete={() => formRef.current?.requestSubmit()} />
      <FormMessage state={state} />
      <div className="flex items-center gap-3">
        <label className="flex min-h-12 shrink-0 cursor-pointer items-center gap-2 text-lg">
          <input
            type="checkbox"
            name="remember"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-6 w-6 accent-amber-500"
          />
          자동 로그인
        </label>
        <SubmitButton className="flex-1">들어가기</SubmitButton>
      </div>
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
