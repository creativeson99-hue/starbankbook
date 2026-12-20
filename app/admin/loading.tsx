export default function Loading() {
  return (
    <div className="flex flex-col gap-3" role="status" aria-label="불러오는 중">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none" />
      ))}
    </div>
  );
}
