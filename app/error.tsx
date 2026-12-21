"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-y-auto items-center justify-center gap-4 px-6 py-16 text-center">
      <p className="text-5xl" aria-hidden>
        😵
      </p>
      <h1 className="text-xl font-bold">앗, 잠깐 문제가 생겼어요</h1>
      <p className="text-slate-500">다시 해 보고, 계속 안 되면 엄마·아빠에게 알려 주세요.</p>
      <button
        type="button"
        onClick={reset}
        className="min-h-12 rounded-2xl bg-amber-500 px-6 text-lg font-bold text-white"
      >
        다시 해 보기
      </button>
      {error.digest && <p className="text-xs text-slate-400">오류 코드 {error.digest}</p>}
    </main>
  );
}
