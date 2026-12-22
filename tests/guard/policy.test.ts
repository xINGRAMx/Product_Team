import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { agentEnvironment } from "@/guard/environment";
import { lockedOptions, roles } from "@/guard/policy";

test("only harmless variables reach an agent", () => {
  const env = agentEnvironment({
    Path: "C:\\Windows",
    HOME: "/home/me",
    ANTHROPIC_API_KEY: "key",
    anthropic_api_key: "key",
    ANTHROPIC_AUTH_TOKEN: "token",
    ANTHROPIC_BASE_URL: "https://example.com",
    ANTHROPIC_PROFILE: "work",
    ANTHROPIC_MODEL: "fable",
    CLAUDE_CODE_USE_BEDROCK: "1",
    CLAUDE_CODE_OAUTH_TOKEN: "token",
    AWS_SECRET_ACCESS_KEY: "secret",
    SOMETHING_NEW: "1",
  });
  expect(env).toEqual({
    Path: "C:\\Windows",
    HOME: "/home/me",
    CLAUDE_CODE_DISABLE_FAST_MODE: "1",
    CLAUDE_CODE_DISABLE_MODEL_ACCESS_FALLBACK: "1",
    CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1",
  });
});

test("no agent has a model that can bill credits, or a terminal", () => {
  for (const { model, tools } of Object.values(roles)) {
    expect(model).toMatch(/^claude-(opus-5-6|sonnet-5-6|haiku-5-5)$/);
    expect(tools).not.toContain("Bash");
    expect(tools).not.toContain("PowerShell");
  }
});

test("saved settings can't loosen the rules", () => {
  const options = lockedOptions("researcher");
  expect(options).toMatchObject({
    settingSources: [],
    strictMcpConfig: true,
    permissionMode: "dontAsk",
    tools: roles.researcher.tools,
    settings: { forceLoginMethod: "claudeai", fastMode: false },
    managedSettings: {
      availableModels: [roles.researcher.model],
      availableModelsMatch: "exact",
      enforceAvailableModels: true,
      deniedModels: ["fable"],
    },
  });
  expect(options.fallbackModel).toBeUndefined();
});

test("every agent gets the subscription-only rule", () => {
  const rules = readFileSync("agents/rules.md", "utf8");
  expect(rules).toContain("only on the user's Claude subscription");
  expect(rules).toContain("Never use usage\n  credits");
});

test("agents can only be started through the guard", () => {
  const source = path.join(process.cwd(), "src");
  const starters = readdirSync(source, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file))
    .filter((file) => {
      const code = readFileSync(path.join(source, file), "utf8");
      return (
        code.includes("@anthropic-ai/") &&
        /\b(query|startup|prewarm)\b/.test(code)
      );
    });
  expect(starters).toEqual([path.join("guard", "run-agent.ts")]);
});
