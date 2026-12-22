import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import { refuseTool } from "@/guard/tools";

let base: string;
let product: string;

beforeAll(() => {
  base = mkdtempSync(path.join(tmpdir(), "guard-"));
  product = path.join(base, "product");
  mkdirSync(product);
  mkdirSync(path.join(base, "product-secret"));
  // A junction, because Windows allows those without special rights.
  symlinkSync(
    path.join(base, "product-secret"),
    path.join(product, "link"),
    "junction",
  );
});
afterAll(() => rmSync(base, { recursive: true }));

const refuse = (tool: string, input: unknown) =>
  refuseTool("researcher", product, tool, input);

test.each([
  "https://claude.ai/settings/usage",
  "https://CLAUDE.AI./settings/billing",
  "https://platform.claude.com/settings/billing",
  "https://console.anthropic.com",
  "not a url",
  undefined,
])("account pages are off limits: %s", (url) => {
  expect(refuse("WebFetch", { url })).toMatch(/off limits/);
});

test("other sites and searches are allowed", () => {
  expect(refuse("WebFetch", { url: "https://notclaude.ai/x" })).toBeNull();
  expect(refuse("WebSearch", { query: "habit trackers" })).toBeNull();
});

test("reading stays inside the product's folder", () => {
  const read = (file_path: unknown) => refuse("Read", { file_path });
  expect(read(path.join(product, "docs", "new.md"))).toBeNull();
  expect(read(path.join(base, "product-secret", "a"))).not.toBeNull();
  expect(read(path.join(product, "link", "a"))).not.toBeNull();
  expect(read("~/.claude/.credentials.json")).not.toBeNull();
  expect(read(undefined)).not.toBeNull();

  expect(refuse("Glob", { pattern: "**/*.md" })).toBeNull();
  expect(refuse("Glob", { pattern: "../**" })).not.toBeNull();
  expect(refuse("Glob", { pattern: path.join(base, "**") })).not.toBeNull();
  expect(refuse("Grep", { pattern: "../" })).toBeNull();
  expect(refuse("Grep", { pattern: "x", path: base })).not.toBeNull();
});

test("tools outside the agent's list are refused", () => {
  for (const tool of ["Bash", "PowerShell", "Write", "Agent", "mcp__x__y"]) {
    expect(refuse(tool, {})).not.toBeNull();
  }
  expect(
    refuseTool("pm", product, "WebFetch", { url: "https://example.com" }),
  ).not.toBeNull();
});
