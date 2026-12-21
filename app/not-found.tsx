import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-y-auto items-center justify-center gap-4 px-6 py-16 text-center">
      <p className="text-5xl" aria-hidden>
        🔭
      </p>
      <h1 className="text-xl font-bold">찾는 화면이 없어요</h1>
      <Link href="/" className="min-h-12 rounded-2xl bg-amber-500 px-6 py-3 text-lg font-bold text-white">
        처음으로
      </Link>
    </main>
  );
}
