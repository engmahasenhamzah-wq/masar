import {
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const learningSources = mysqlTable("learning_sources", {
  id: varchar("id", { length: 64 }).primaryKey(),
  title: varchar("title", { length: 500 }).notNull(),
  url: text("url").notNull(),
  urlHash: varchar("urlHash", { length: 64 }).notNull().unique(),
  publisher: varchar("publisher", { length: 200 }).notNull(),
  category: mysqlEnum("category", [
    "jordan",
    "pisa",
    "international",
  ]).notNull(),
  grade: varchar("grade", { length: 40 }).notNull().default(""),
  semester: varchar("semester", { length: 100 }).notNull().default(""),
  documentKind: varchar("documentKind", { length: 160 }).notNull().default(""),
  editionYear: varchar("editionYear", { length: 40 })
    .notNull()
    .default("غير متحقق"),
  editionEvidence: text("editionEvidence").notNull(),
  verificationNote: text("verificationNote").notNull(),
  contentStatus: mysqlEnum("contentStatus", [
    "catalogued",
    "indexed",
    "unreadable",
    "failed",
  ])
    .notNull()
    .default("catalogued"),
  contentHash: varchar("contentHash", { length: 64 }),
  checkedAt: timestamp("checkedAt").defaultNow().notNull(),
  indexedAt: timestamp("indexedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const sourcePassages = mysqlTable(
  "source_passages",
  {
    id: int("id").autoincrement().primaryKey(),
    sourceId: varchar("sourceId", { length: 64 })
      .notNull()
      .references(() => learningSources.id, { onDelete: "restrict" }),
    passageKey: varchar("passageKey", { length: 64 }).notNull().unique(),
    page: int("page").notNull(),
    locationKind: mysqlEnum("locationKind", ["pdf", "web"])
      .notNull()
      .default("web"),
    content: text("content").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("source_passages_source_id_idx").on(table.sourceId)]
);

export const sourceSyncRuns = mysqlTable("source_sync_runs", {
  id: varchar("id", { length: 64 }).primaryKey(),
  status: mysqlEnum("status", [
    "running",
    "success",
    "partial",
    "failed",
  ]).notNull(),
  triggerKind: varchar("triggerKind", { length: 40 }).notNull(),
  foundCount: int("foundCount").notNull().default(0),
  indexedCount: int("indexedCount").notNull().default(0),
  failedCount: int("failedCount").notNull().default(0),
  note: text("note").notNull(),
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  finishedAt: timestamp("finishedAt"),
});

export const sourceSyncSettings = mysqlTable("source_sync_settings", {
  id: varchar("id", { length: 40 }).primaryKey(),
  taskUid: varchar("taskUid", { length: 160 }),
  frequency: varchar("frequency", { length: 100 })
    .notNull()
    .default("pending_publication"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const assistantUsageDays = mysqlTable("assistant_usage_days", {
  day: varchar("day", { length: 10 }).primaryKey(),
  calls: int("calls").notNull().default(0),
});
