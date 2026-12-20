// 서버(Vercel, UTC)에서 그려도 한국 시간으로 보이게 시간대를 고정한다.
const TZ = "Asia/Seoul";

const dayFmt = new Intl.DateTimeFormat("ko-KR", { timeZone: TZ, month: "long", day: "numeric", weekday: "short" });
const timeFmt = new Intl.DateTimeFormat("ko-KR", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
const keyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });

export const fmtDay = (d: Date) => dayFmt.format(d);
export const fmtTime = (d: Date) => timeFmt.format(d);
export const dayKey = (d: Date) => keyFmt.format(d);
export const fmtStars = (n: number) => n.toLocaleString("ko-KR");
export const signed = (n: number) => `${n > 0 ? "+" : "−"}${fmtStars(Math.abs(n))}`;
