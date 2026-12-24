import {
  pgTable,
  pgEnum,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  index,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const roleEnum = pgEnum("role", ["admin", "kid"]);
export const placeEnum = pgEnum("place", ["school", "academy", "home"]);
export const earnStatusEnum = pgEnum("earn_status", ["pending", "approved", "rejected"]);
export const orderStatusEnum = pgEnum("order_status", ["preparing", "delivered", "rejected"]);
export const txTypeEnum = pgEnum("tx_type", ["earn", "spend", "refund", "adjust"]);

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const families = pgTable("families", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  createdAt: createdAt(),
});

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    familyId: uuid("family_id")
      .notNull()
      .references(() => families.id, { onDelete: "cascade" }),
    nickname: text("nickname").notNull(),
    // 중복 확인용: 앞뒤 공백 제거 + NFC + 소문자
    nicknameKey: text("nickname_key").notNull().unique(),
    pinHash: text("pin_hash").notNull(),
    role: roleEnum("role").notNull(),
    balance: integer("balance").notNull().default(0),
    // 예전 잠금 방식의 열. 지금은 auth_attempts가 대신한다(이전 배포와 함께 돌아가도록 남겨 둠).
    failedAttempts: integer("failed_attempts").notNull().default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    // 아이가 축하 화면으로 본 마지막 적립 시각(DB 값 그대로, 마이크로초). 기기와 상관없이 한 번만 축하한다.
    celebratedUntil: timestamp("celebrated_until", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("users_family_idx").on(t.familyId),
    check("users_balance_nonneg", sql`${t.balance} >= 0`),
  ],
);

export const rewardRules = pgTable(
  "reward_rules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    familyId: uuid("family_id")
      .notNull()
      .references(() => families.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    place: placeEnum("place").notNull(),
    stars: integer("stars").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [
    index("rules_family_idx").on(t.familyId),
    check("rules_stars_range", sql`${t.stars} between 1 and 1000`),
  ],
);

export const earnRequests = pgTable(
  "earn_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kidId: uuid("kid_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ruleId: uuid("rule_id")
      .notNull()
      .references(() => rewardRules.id),
    titleSnapshot: text("title_snapshot").notNull(),
    starsSnapshot: integer("stars_snapshot").notNull(),
    memo: text("memo"),
    status: earnStatusEnum("status").notNull().default("pending"),
    rejectReason: text("reject_reason"),
    decidedBy: uuid("decided_by").references(() => users.id),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("earn_kid_status_idx").on(t.kidId, t.status)],
);

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    familyId: uuid("family_id")
      .notNull()
      .references(() => families.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    price: integer("price").notNull(),
    // 기본 아이콘 세트의 키 (예: "pencil", "toy")
    icon: text("icon").notNull().default("gift"),
    description: text("description"),
    // null = 무제한
    stock: integer("stock"),
    isActive: boolean("is_active").notNull().default(true),
    // 주문 기록이 있는 상품은 지우지 않고 삭제 시점을 남겨 목록에서 숨긴다.
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("products_family_idx").on(t.familyId),
    check("products_price_pos", sql`${t.price} > 0`),
  ],
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kidId: uuid("kid_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id),
    nameSnapshot: text("name_snapshot").notNull(),
    priceSnapshot: integer("price_snapshot").notNull(),
    status: orderStatusEnum("status").notNull().default("preparing"),
    decidedBy: uuid("decided_by").references(() => users.id),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("orders_kid_status_idx").on(t.kidId, t.status)],
);

// 통장 원장: 추가만 하고 수정·삭제하지 않는다.
export const starTransactions = pgTable(
  "star_transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kidId: uuid("kid_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: txTypeEnum("type").notNull(),
    amount: integer("amount").notNull(),
    balanceAfter: integer("balance_after").notNull(),
    earnRequestId: uuid("earn_request_id").references(() => earnRequests.id),
    orderId: uuid("order_id").references(() => orders.id),
    memo: text("memo"),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    createdAt: createdAt(),
  },
  (t) => [index("tx_kid_created_idx").on(t.kidId, t.createdAt)],
);

// 로그인·가입 코드 시도 횟수. 없는 닉네임도 똑같이 세므로 users와 연결하지 않는다.
export const authAttempts = pgTable(
  "auth_attempts",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull().default(1),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("auth_attempts_updated_idx").on(t.updatedAt)],
);

export type User = typeof users.$inferSelect;
export type Role = (typeof roleEnum.enumValues)[number];
