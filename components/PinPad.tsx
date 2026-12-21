"use client";

import { useImperativeHandle, useRef, useState } from "react";

export type PinPadHandle = { focus: () => void; clear: () => void };

/**
 * 숫자 4자리 입력용 큰 키패드. 값은 name 속성의 hidden input으로 폼에 실린다.
 * 키보드가 있는 태블릿에서는 숫자·백스페이스·엔터도 받는다.
 */
export function PinPad({
  name = "pin",
  label = "비밀번호 4자리",
  ref,
  onComplete,
}: {
  name?: string;
  label?: string;
  ref?: React.Ref<PinPadHandle>;
  onComplete?: () => void;
}) {
  const [pin, setPin] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);
  const firstKey = useRef<HTMLButtonElement>(null);

  useImperativeHandle(ref, () => ({
    focus: () => {
      boxRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      firstKey.current?.focus({ preventScroll: true });
    },
    clear: () => setPin(""),
  }));

  const press = (d: string) => setPin((p) => (p.length < 4 ? p + d : p));
  const back = () => setPin((p) => p.slice(0, -1));

  return (
    <div
      ref={boxRef}
      className="flex flex-col items-center gap-3 [@media(max-height:720px)]:gap-2"
      onKeyDown={(e) => {
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          press(e.key);
        } else if (e.key === "Backspace") {
          e.preventDefault();
          back();
        } else if (e.key === "Enter" && pin.length === 4) {
          e.preventDefault();
          onComplete?.();
        }
      }}
    >
      <p className="text-lg font-semibold text-slate-600 [@media(max-height:720px)]:text-base">{label}</p>
      <input type="hidden" name={name} value={pin} />
      <div className="flex gap-3" role="status" aria-label={`${pin.length}자리 입력됨`}>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`h-5 w-5 rounded-full border-2 border-amber-500 ${i < pin.length ? "bg-amber-500" : "bg-white"}`}
          />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3 [@media(max-height:720px)]:gap-2 [@media(max-height:620px)]:gap-1.5">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d, i) => (
          <Key key={d} ref={i === 0 ? firstKey : undefined} onClick={() => press(d)}>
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
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { small?: boolean; ref?: React.Ref<HTMLButtonElement> }) {
  return (
    <button
      type="button"
      className={`h-16 w-16 rounded-2xl bg-white font-bold text-slate-800 shadow-sm ring-1 ring-slate-200 outline-none focus-visible:ring-2 focus-visible:ring-amber-500 active:scale-95 active:bg-amber-100 [@media(max-height:720px)]:h-12 [@media(max-height:720px)]:w-[4.5rem] [@media(max-height:620px)]:h-11 ${small ? "text-base" : "text-2xl"}`}
      {...props}
    >
      {children}
    </button>
  );
}
