import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { type AppDatabase, openDatabase } from "@/db/client";
import { listDecisions, listTasks } from "@/db/queries";
import { decisions, tasks } from "@/db/schema";

let folder: string;
let db: AppDatabase;

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "product-team-"));
  db = openDatabase(path.join(folder, "nested", "test.db"));
});

afterEach(() => {
  db.$client.close();
  rmSync(folder, { recursive: true });
});

test("a new database starts empty", () => {
  expect(listTasks(db)).toEqual([]);
  expect(listDecisions(db)).toEqual([]);
});

test("tasks and decisions survive closing and reopening the app", () => {
  db.insert(tasks)
    .values({ title: "Interview users", agent: "researcher" })
    .run();
  db.insert(decisions)
    .values({ problem: "Which first?", decision: "Email", reason: "Quicker" })
    .run();
  db.$client.close();

  db = openDatabase(path.join(folder, "nested", "test.db"));

  expect(listTasks(db)).toMatchObject([
    { title: "Interview users", agent: "researcher", status: "next" },
  ]);
  expect(listDecisions(db)).toMatchObject([
    { problem: "Which first?", decision: "Email", reason: "Quicker" },
  ]);
});

test("decisions are listed newest first", () => {
  for (const problem of ["first", "second"]) {
    db.insert(decisions).values({ problem, decision: "-", reason: "-" }).run();
  }
  expect(listDecisions(db).map((item) => item.problem)).toEqual([
    "second",
    "first",
  ]);
});
