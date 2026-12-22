import { mkdirSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import Database from "better-sqlite3";

const data = path.resolve("test-results/data");

test("only answers on this computer's own address", async ({ request }) => {
  const response = await request.get("/", {
    headers: { host: "evil.example" },
  });
  expect(response.status()).toBe(403);
});

test("from a goal to a repo, a question and a sign-in request", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Message").fill("Build a **habit** tracker");
  await page.getByLabel("Message").press("Enter");
  await expect(page.getByText("Build a habit tracker")).toBeVisible();
  await expect(page.getByLabel("Message")).toHaveValue("");

  await page.getByLabel("Which GitHub repo").fill("my repo");
  await page.getByRole("button", { name: "Use repo" }).click();
  await expect(page.getByText("Enter a GitHub repo address")).toBeVisible();

  // A copy that is already there, so the test needs no internet.
  mkdirSync(path.join(data, "products", "you__habits"), { recursive: true });
  await page.getByLabel("Which GitHub repo").fill("github.com/you/habits");
  await page.getByRole("button", { name: "Use repo" }).click();

  // The real Claude Code starts here, signed out.
  await expect(page.getByText("isn’t signed in on this computer")).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.getByText("Current goal · habits")).toBeVisible();
  await expect(page.getByRole("button", { name: "Stop" })).toBeDisabled();

  // What the PM would have written. The screen picks it up by itself.
  const db = new Database(path.join(data, "product-team.db"));
  db.prepare(
    "insert into questions (product_id, question, options, recommended) values (1, ?, ?, 0)",
  ).run(
    "Who is it for?",
    JSON.stringify([
      { label: "Small teams", note: "Quickest to test" },
      { label: "Companies", note: "Needs admin roles" },
    ]),
  );
  db.prepare(
    "insert into tasks (product_id, title, agent, status, result) values (1, 'Find rivals', 'researcher', 'done', 'Three **rivals**')",
  ).run();
  db.close();

  await page.getByText("Read the report").click();
  await expect(page.getByText("Three rivals")).toBeVisible();
  await page.getByRole("button", { name: /Small teams.*recommends/ }).click();
  await expect(page.getByText("Key question for you")).toBeHidden();
  await expect(page.getByText("Small teams", { exact: true })).toBeVisible();
});
