import Link from "next/link";
import { LoginForm } from "@/components/AuthForms";

export default function LoginPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-10 lg:flex-row lg:gap-24">
      <header className="text-center">
        <div className="text-6xl lg:text-9xl" aria-hidden>
          ⭐
        </div>
        <h1 className="mt-2 text-3xl font-extrabold text-amber-600 lg:text-5xl">별 통장</h1>
        <p className="mt-1 text-slate-500">열심히 한 만큼 별이 쌓여요</p>
      </header>
      <div className="flex w-full max-w-sm flex-col items-center gap-6">
        <LoginForm />
        <Link href="/signup" className="text-base text-slate-500 underline underline-offset-4">
          부모님 처음이세요? 가족 만들기
        </Link>
      </div>
    </main>
  );
}
