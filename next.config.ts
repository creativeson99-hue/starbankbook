import type { NextConfig } from "next";

// 모든 화면이 로그인한 사용자별 데이터라 정적 캐시(cacheComponents)는 쓰지 않는다.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
