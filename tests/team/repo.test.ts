import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test } from "vitest";
import { downloadRepo, parseRepo } from "@/team/repo";

test.each([
  "https://github.com/You/Habit-Tracker",
  "https://github.com/you/habit-tracker.git",
  " github.com/you/habit-tracker/ ",
])("reads %s", (text) => {
  expect(parseRepo(text)).toMatchObject({
    url: "https://github.com/you/habit-tracker",
    folder: "you__habit-tracker",
  });
});

test.each([
  "",
  "habit tracker",
  "https://example.com/you/repo",
  "https://github.com/you",
  "https://github.com/you/..",
  "https://github.com/you/repo/tree/main",
  "--upload-pack=bad",
  "Look at https://github.com/you/repo",
])("refuses %j", (text) => {
  expect(parseRepo(text)).toBeNull();
});

test("downloads a repo, and leaves nothing behind when that fails", async () => {
  const base = mkdtempSync(path.join(tmpdir(), "repo-"));
  try {
    const source = path.join(base, "source");
    execFileSync("git", ["init", "--quiet", source]);
    await downloadRepo(source, path.join(base, "copy"));
    expect(existsSync(path.join(base, "copy", ".git"))).toBe(true);

    const missing = path.join(base, "missing");
    await expect(
      downloadRepo(path.join(base, "nothing"), missing),
    ).rejects.toThrow();
    expect(existsSync(missing)).toBe(false);
  } finally {
    rmSync(base, { recursive: true, force: true, maxRetries: 5 });
  }
});
