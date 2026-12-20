import Link from "next/link";
import { SignupForm } from "@/components/AuthForms";

export default function SignupPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-10">
      <header className="text-center">
        <h1 className="text-2xl font-extrabold text-amber-600">가족 만들기</h1>
        <p className="mt-1 text-slate-500">부모님 계정을 만들면 가족이 함께 생겨요.</p>
      </header>
      <SignupForm />
      <Link href="/" className="text-base text-slate-500 underline underline-offset-4">
        로그인으로 돌아가기
      </Link>
    </main>
  );
}
