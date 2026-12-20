import "server-only";
import { Pool } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

// 별 적립·구매는 잔액 갱신과 원장 기록을 한 트랜잭션으로 묶어야 하므로
// HTTP 드라이버 대신 트랜잭션을 지원하는 Pool(WebSocket) 드라이버를 쓴다.
let _db: NeonDatabase<typeof schema> | null = null;

export function db() {
  if (!_db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL 환경 변수가 없습니다.");
    _db = drizzle({ client: new Pool({ connectionString: url }), schema });
  }
  return _db;
}

export { schema };
