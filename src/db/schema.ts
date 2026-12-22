import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

const id = () => integer("id").primaryKey({ autoIncrement: true });

const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`);

export const taskStatuses = ["next", "doing", "waiting", "done"] as const;

/** Work items on the board. */
export const tasks = sqliteTable("tasks", {
  id: id(),
  title: text("title").notNull(),
  agent: text("agent").notNull(),
  status: text("status", { enum: taskStatuses }).notNull().default("next"),
  createdAt: createdAt(),
});

/** Decisions the PM made alone, shown to the user with the reason. */
export const decisions = sqliteTable("decisions", {
  id: id(),
  problem: text("problem").notNull(),
  decision: text("decision").notNull(),
  reason: text("reason").notNull(),
  createdAt: createdAt(),
});

export type Task = typeof tasks.$inferSelect;
export type Decision = typeof decisions.$inferSelect;
