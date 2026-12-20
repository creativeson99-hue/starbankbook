import { defineConfig } from "drizzle-kit";

// 로컬에서는 .env.local의 DATABASE_URL을 쓴다 (Vercel에서는 환경 변수가 이미 있음).
try {
  process.loadEnvFile(".env.local");
} catch {}

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL! },
});
