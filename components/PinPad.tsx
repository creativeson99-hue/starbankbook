"use client";

import { useState } from "react";

/** 숫자 4자리 입력용 큰 키패드. 값은 name 속성의 hidden input으로 폼에 실린다. */
export function PinPad({ name = "pin", label = "비밀번호 4자리" }: { name?: string; label?: string }) {
  const [pin, setPin] = useState("");
  const press = (d: string) => setPin((p) => (p.length < 4 ? p + d : p));
  const back = () => setPin((p) => p.slice(0, -1));

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-lg font-semibold text-slate-600">{label}</p>
      <input type="hidden" name={name} value={pin} />
      <div className="flex gap-3" aria-label={`${pin.length}자리 입력됨`}>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`h-5 w-5 rounded-full border-2 border-amber-500 ${i < pin.length ? "bg-amber-500" : "bg-white"}`}
          />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <Key key={d} onClick={() => press(d)}>
            {d}
          </Key>
        ))}
        <Key onClick={() => setPin("")} aria-label="모두 지우기" small>
          지움
        </Key>
        <Key onClick={() => press("0")}>0</Key>
        <Key onClick={back} aria-label="한 칸 지우기" small>
          ←
        </Key>
      </div>
    </div>
  );
}

function Key({
  children,
  small,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { small?: boolean }) {
  return (
    <button
      type="button"
      className={`h-16 w-16 rounded-2xl bg-white font-bold text-slate-800 shadow-sm ring-1 ring-slate-200 active:scale-95 active:bg-amber-100 ${small ? "text-base" : "text-2xl"}`}
      {...props}
    >
      {children}
    </button>
  );
}
