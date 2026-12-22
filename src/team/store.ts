import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import type { AppDatabase } from "@/db/client";
import {
  decisions,
  inbox,
  messages,
  products,
  questions,
  type TeamState,
  tasks,
  teamState,
} from "@/db/schema";

export function getState(db: AppDatabase): TeamState {
  db.insert(teamState).values({ id: 1 }).onConflictDoNothing().run();
  const state = db.select().from(teamState).get();
  if (!state) throw new Error("The team's state is missing.");
  return state;
}

export function setState(
  db: AppDatabase,
  change: Partial<Omit<TeamState, "id">>,
) {
  getState(db);
  db.update(teamState).set(change).run();
}

export function getProduct(db: AppDatabase, id: number | null) {
  if (id === null) return undefined;
  return db.select().from(products).where(eq(products.id, id)).get();
}

export function addMessage(
  db: AppDatabase,
  author: "user" | "pm",
  text: string,
) {
  db.insert(messages).values({ author, text }).run();
}

export function addToInbox(db: AppDatabase, text: string) {
  db.insert(inbox).values({ text }).run();
}

export function listInbox(db: AppDatabase) {
  return db.select().from(inbox).orderBy(asc(inbox.id)).all();
}

export function clearInbox(db: AppDatabase, ids: number[]) {
  db.delete(inbox).where(inArray(inbox.id, ids)).run();
}

/** The latest 200 messages, oldest first. */
export function listMessages(db: AppDatabase) {
  return db
    .select()
    .from(messages)
    .orderBy(desc(messages.id))
    .limit(200)
    .all()
    .reverse();
}

export function listTasks(db: AppDatabase, productId: number) {
  return db
    .select()
    .from(tasks)
    .where(eq(tasks.productId, productId))
    .orderBy(asc(tasks.id))
    .all();
}

/** Newest first. */
export function listDecisions(db: AppDatabase, productId: number) {
  return db
    .select()
    .from(decisions)
    .where(eq(decisions.productId, productId))
    .orderBy(desc(decisions.id))
    .all();
}

export function listOpenQuestions(db: AppDatabase, productId: number) {
  return db
    .select()
    .from(questions)
    .where(and(eq(questions.productId, productId), isNull(questions.answer)))
    .orderBy(asc(questions.id))
    .all();
}
