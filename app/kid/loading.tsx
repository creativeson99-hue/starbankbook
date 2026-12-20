export default function Loading() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 py-20" role="status" aria-live="polite">
      <span className="animate-bounce text-5xl motion-reduce:animate-none" aria-hidden>
        ⭐
      </span>
      <p className="text-slate-500">별을 세고 있어요…</p>
    </div>
  );
}
