export function ComingSoon({ title, week }: { title: string; week: number }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 py-16 text-center">
      <p className="text-4xl" aria-hidden>
        🚧
      </p>
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="text-slate-500">곧 열려요 ({week}주차 작업)</p>
    </div>
  );
}
