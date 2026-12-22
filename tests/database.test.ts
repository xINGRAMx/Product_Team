import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { afterEach, beforeEach, expect, test } from "vitest";
import { type AppDatabase, openDatabase } from "@/db/client";
import { addMessage, listMessages, listTasks } from "@/team/store";

let folder: string;
let file: string;
let db: AppDatabase | undefined;

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "product-team-"));
  file = path.join(folder, "nested", "test.db");
});

afterEach(() => {
  db?.$client.close();
  rmSync(folder, { recursive: true });
});

test("the chat survives closing and reopening the app", () => {
  db = openDatabase(file);
  expect(listMessages(db)).toEqual([]);
  addMessage(db, "user", "Build a habit tracker");
  db.$client.close();

  db = openDatabase(file);
  expect(listMessages(db)).toMatchObject([
    { author: "user", text: "Build a habit tracker" },
  ]);
});

test("a database from the first version still opens", () => {
  const first = path.join(folder, "drizzle");
  mkdirSync(path.join(first, "meta"), { recursive: true });
  mkdirSync(path.dirname(file));
  copyFileSync("drizzle/0000_init.sql", path.join(first, "0000_init.sql"));
  copyFileSync(
    "tests/fixtures/first-version-journal.json",
    path.join(first, "meta", "_journal.json"),
  );
  const old = new Database(file);
  migrate(drizzle(old), { migrationsFolder: first });
  old.close();

  db = openDatabase(file);
  expect(listTasks(db, 1)).toEqual([]);
});
