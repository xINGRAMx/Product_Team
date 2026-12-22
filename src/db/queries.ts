import { asc, desc } from "drizzle-orm";
import type { AppDatabase } from "./client";
import { decisions, tasks } from "./schema";

export function listTasks(db: AppDatabase) {
  return db.select().from(tasks).orderBy(asc(tasks.id)).all();
}

/** Newest first. */
export function listDecisions(db: AppDatabase) {
  return db.select().from(decisions).orderBy(desc(decisions.id)).all();
}
