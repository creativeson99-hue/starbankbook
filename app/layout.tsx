import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "별 통장",
  description: "열심히 한 만큼 별이 쌓이는 우리 가족 통장",
  // iOS 홈 화면에 추가했을 때 이름과 상단바
  appleWebApp: { capable: true, title: "별 통장", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f59e0b",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex h-dvh flex-col overflow-hidden bg-amber-50 text-slate-800">{children}</body>
    </html>
  );
}
