import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { query } from "@anthropic-ai/claude-agent-sdk";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { type AppDatabase, openDatabase } from "@/db/client";
import { runAgent } from "@/guard/run-agent";
import { createTeam } from "@/team/team";
import { type ApiRequest, startFakeApi } from "./fake-api";

// These tests start the real Claude Code. It is signed out, or talks to a
// stand-in for the Claude API, so they never use anyone's plan.

let base: string;
let db: AppDatabase;

beforeEach(() => {
  base = mkdtempSync(path.join(tmpdir(), "real-claude-"));
  mkdirSync(path.join(base, "config"));
  vi.stubEnv("CLAUDE_CONFIG_DIR", path.join(base, "config"));
  db = openDatabase(":memory:");
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  db.$client.close();
  await rm(base, cleanUp);
}, 40_000);

/**
 * Claude Code may still be closing, and Windows then keeps its folder. Wait
 * without blocking, because the SDK needs its timers to close it.
 */
const cleanUp = { recursive: true, force: true, maxRetries: 20 };

test("an API key on this computer is never used", async () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-test-key");
  vi.stubEnv("ANTHROPIC_AUTH_TOKEN", "test-token");
  await expect(
    runAgent({ role: "researcher", message: "Hello", folder: base, cap: 1 }),
  ).rejects.toMatchObject({ kind: "signed-out" });
}, 60_000);

test("an API key saved in Claude Code stops the run before it sends anything", async () => {
  const api = await startFakeApi(() => [{ type: "text", text: "Hi" }]);
  try {
    const run = runAgent(
      { role: "researcher", message: "Hello", folder: base, cap: 1 },
      ({ prompt, options }) =>
        query({
          prompt,
          options: {
            ...options,
            settings: {},
            env: {
              ...options?.env,
              NO_PROXY: "127.0.0.1",
              ANTHROPIC_BASE_URL: api.url,
              ANTHROPIC_API_KEY: "sk-ant-test-key",
            },
          },
        }),
    );
    await expect(run).rejects.toMatchObject({ kind: "not-subscription" });
    expect(api.requests).toEqual([]);
  } finally {
    api.close();
  }
}, 60_000);

test("the PM asks, delegates and gets the report", async () => {
  const product = path.join(base, "product");
  mkdirSync(product);
  const secret = path.join(base, "secret.txt");
  writeFileSync(secret, "TOP-SECRET");

  const api = await startFakeApi((request) => {
    const said = JSON.stringify(request.messages);
    const usedTools = said.includes("tool_result");
    if (isResearcher(request)) {
      return usedTools
        ? [{ type: "text", text: "REPORT: three rivals." }]
        : [
            { type: "tool_use", name: "Read", input: { file_path: secret } },
            { type: "tool_use", name: "Bash", input: { command: "ls" } },
          ];
    }
    if (said.includes("REPORT")) return [{ type: "text", text: "Summary." }];
    if (usedTools) return [{ type: "text", text: "On it." }];
    return [
      pmTool("set_goal", { goal: "Habit tracker" }),
      pmTool("ask_user", {
        question: "Who is it for?",
        options: [
          { label: "Teams", note: "Quick to test" },
          { label: "Everyone", note: "Bigger" },
        ],
        recommended: 0,
      }),
      pmTool("record_decision", {
        problem: "Which platform first?",
        decision: "Web",
        reason: "No install",
      }),
      pmTool("create_task", {
        agent: "researcher",
        title: "Find rivals",
        brief: "Who else does this?",
      }),
    ];
  });

  try {
    const team = createTeam(db, {
      download: async (_, folder) => {
        productFolder = folder;
      },
      run: (run) =>
        runAgent({ ...run, folder: product }, ({ prompt, options }) =>
          query({
            prompt,
            options: {
              ...options,
              settings: { fastMode: false },
              env: {
                ...options?.env,
                NO_PROXY: "127.0.0.1",
                ANTHROPIC_BASE_URL: api.url,
                ANTHROPIC_AUTH_TOKEN: "test-token",
              },
            },
          }),
        ),
    });
    let productFolder = "";
    await team.sendMessage("Build a habit tracker");
    await team.chooseRepo("https://github.com/you/habits");
    await team.idle();

    expect(productFolder).toContain("you__habits");
    expect(team.snapshot()).toMatchObject({
      problem: null,
      product: { goal: "Habit tracker" },
      questions: [{ question: "Who is it for?" }],
      decisions: [{ decision: "Web" }],
      tasks: [{ status: "done", result: "REPORT: three rivals." }],
      messages: [{ author: "user" }, { text: "On it." }, { text: "Summary." }],
    });

    const sent = JSON.stringify(api.requests);
    expect(sent).not.toContain("TOP-SECRET");
    expect(sent).toContain("current product's folder");
    // The PM's second run still knows the first one.
    const last = api.requests.findLast((request) => !isResearcher(request));
    expect(JSON.stringify(last?.messages)).toContain("Build a habit tracker");

    for (const request of api.requests) {
      expect(JSON.stringify(request.system)).toContain(
        "only on the user's Claude subscription",
      );
      expect(request.model).toMatch(
        isResearcher(request) ? /^claude-haiku-5-5/ : /^claude-opus-5-6/,
      );
      expect(request.tools?.map((tool) => tool.name)).not.toContain("Bash");
    }
  } finally {
    api.close();
  }
}, 90_000);

const pmTool = (name: string, input: unknown) => ({
  type: "tool_use" as const,
  name: `mcp__team__${name}`,
  input,
});

const isResearcher = (request: ApiRequest) =>
  JSON.stringify(request.system).includes("You are the Researcher");
