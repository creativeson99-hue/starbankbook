"use client";

import { useFormStatus } from "react-dom";
import type { FormState } from "@/lib/validation";

export function SubmitButton({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`min-h-12 rounded-2xl bg-amber-500 px-6 text-lg font-bold text-white shadow-sm active:scale-[0.98] disabled:opacity-60 ${className}`}
    >
      {pending ? "잠깐만요…" : children}
    </button>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (state?.error)
    return (
      <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-base text-rose-700">
        {state.error}
      </p>
    );
  if (state?.ok)
    return (
      <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-base text-emerald-700">
        {state.ok}
      </p>
    );
  return null;
}

export const inputClass =
  "min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-lg outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200";
