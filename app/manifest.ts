import type { MetadataRoute } from "next";

// 폰 홈 화면에 추가하면 "별 통장" 앱처럼 열린다.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "별 통장",
    short_name: "별 통장",
    description: "열심히 한 만큼 별이 쌓이는 우리 가족 통장",
    lang: "ko",
    start_url: "/",
    display: "standalone",
    // 폰은 세로, 태블릿은 가로로도 쓸 수 있게 방향을 고정하지 않는다.
    orientation: "any",
    background_color: "#fffbeb",
    theme_color: "#f59e0b",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
