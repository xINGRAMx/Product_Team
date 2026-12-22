import { mkdirSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

/** Opens the database file, creating it and applying new migrations if needed. */
export function openDatabase(file: string) {
  if (file !== ":memory:") {
    mkdirSync(path.dirname(file), { recursive: true });
  }
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  return db;
}

export type AppDatabase = ReturnType<typeof openDatabase>;

// Next.js reloads modules in development, so the connection lives on globalThis.
const store = globalThis as typeof globalThis & { appDatabase?: AppDatabase };

export function getDatabase(): AppDatabase {
  store.appDatabase ??= openDatabase(
    process.env.DATABASE_FILE ?? path.join("data", "product-team.db"),
  );
  return store.appDatabase;
}
