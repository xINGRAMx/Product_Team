import { sql } from "drizzle-orm";
import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

const id = () => integer("id").primaryKey({ autoIncrement: true });

const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`);

const productId = () => integer("product_id").references(() => products.id);

/** Each product the team works on, with its own repo. */
export const products = sqliteTable("products", {
  id: id(),
  name: text("name").notNull(),
  repo: text("repo").notNull().unique(),
  goal: text("goal"),
  /** The PM's Claude Code conversation about this product. */
  pmSession: text("pm_session"),
  createdAt: createdAt(),
});

export const taskStatuses = ["next", "doing", "waiting", "done"] as const;

/** Work items on the board. */
export const tasks = sqliteTable("tasks", {
  id: id(),
  productId: productId(),
  title: text("title").notNull(),
  agent: text("agent").notNull(),
  brief: text("brief").notNull().default(""),
  result: text("result"),
  status: text("status", { enum: taskStatuses }).notNull().default("next"),
  createdAt: createdAt(),
});

/** Decisions the PM made alone, shown to the user with the reason. */
export const decisions = sqliteTable("decisions", {
  id: id(),
  productId: productId(),
  problem: text("problem").notNull(),
  decision: text("decision").notNull(),
  reason: text("reason").notNull(),
  createdAt: createdAt(),
});

export type QuestionOption = { label: string; note: string };

/** Key questions from the PM. Open until there is an answer. */
export const questions = sqliteTable("questions", {
  id: id(),
  productId: productId(),
  question: text("question").notNull(),
  options: text("options", { mode: "json" })
    .$type<QuestionOption[]>()
    .notNull(),
  recommended: integer("recommended").notNull(),
  answer: text("answer"),
  createdAt: createdAt(),
});

/** The chat between the user and the PM. */
export const messages = sqliteTable("messages", {
  id: id(),
  author: text("author", { enum: ["user", "pm"] }).notNull(),
  text: text("text").notNull(),
  createdAt: createdAt(),
});

/** What the PM still has to read: messages, answers and finished work. */
export const inbox = sqliteTable("inbox", {
  id: id(),
  text: text("text").notNull(),
});

export const problemKinds = [
  "signed-out",
  "not-subscription",
  "limit",
  "cap",
  "stopped",
  "closed",
  "failed",
] as const;

/** One row with what the team is doing now. */
export const teamState = sqliteTable("team_state", {
  id: integer("id").primaryKey(),
  /** Empty until the user provides the repo for a new product. */
  productId: productId(),
  /** Size of the work since the user last wrote, compared with the cap. */
  runSize: real("run_size").notNull().default(0),
  /** Why the team is not working, until the user continues. */
  problem: text("problem", { enum: problemKinds }),
  resetsAt: integer("resets_at", { mode: "timestamp" }),
});

export type Product = typeof products.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type Decision = typeof decisions.$inferSelect;
export type Question = typeof questions.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type TeamState = typeof teamState.$inferSelect;
