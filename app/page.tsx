import Link from "next/link";
import { LoginForm } from "@/components/AuthForms";

export default function LoginPage() {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <div className="flex min-h-full flex-col items-center justify-center gap-6 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] lg:flex-row lg:gap-24 [@media(max-height:760px)]:gap-3 [@media(max-height:760px)]:py-3">
      <header className="text-center [@media(max-height:760px)]:flex [@media(max-height:760px)]:items-center [@media(max-height:760px)]:gap-2">
        <div className="text-6xl lg:text-9xl [@media(max-height:760px)]:text-3xl" aria-hidden>
          ⭐
        </div>
        <h1 className="mt-2 text-3xl font-extrabold text-amber-600 lg:text-5xl [@media(max-height:760px)]:mt-0 [@media(max-height:760px)]:text-2xl">
          별 통장
        </h1>
        <p className="mt-1 text-slate-500 [@media(max-height:760px)]:hidden">열심히 한 만큼 별이 쌓여요</p>
      </header>
      <div className="flex w-full max-w-sm flex-col items-center gap-4 [@media(max-height:760px)]:gap-2">
        <LoginForm />
        <Link href="/signup" className="text-base text-slate-500 underline underline-offset-4">
          부모님 처음이세요? 가족 만들기
        </Link>
      </div>
      </div>
    </main>
  );
}
