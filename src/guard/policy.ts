import type { Options } from "@anthropic-ai/claude-agent-sdk";
import { agentEnvironment } from "./environment";

/** The tools this app gives the PM, as Claude Code names them. */
export const pmToolServer = "team";
export const pmTools = [
  "set_goal",
  "ask_user",
  "close_question",
  "create_task",
  "record_decision",
  "start_new_product",
] as const;

/**
 * Agents that may run, with the one model and the only built-in tools each may
 * use. An agent that isn't listed can't start. Fable models can be billed to
 * usage credits, so they must never be added.
 */
export const roles: Record<
  "pm" | "researcher",
  { model: string; tools: string[]; teamTools: string[] }
> = {
  pm: {
    model: "claude-opus-5-6",
    tools: ["Read", "Grep", "Glob"],
    teamTools: pmTools.map((name) => `mcp__${pmToolServer}__${name}`),
  },
  researcher: {
    model: "claude-haiku-5-5",
    tools: ["WebSearch", "WebFetch", "Read", "Grep", "Glob"],
    teamTools: [],
  },
};

export type RoleId = keyof typeof roles;

/**
 * Keeps an agent on the user's subscription: no API key, no paid models or fast
 * mode, and no settings, hooks or plugins saved elsewhere on this computer.
 */
export function lockedOptions(role: RoleId): Options {
  const { model, tools, teamTools } = roles[role];
  return {
    model,
    // Saves the extra request that would otherwise write a title.
    title: `Product Team: ${role}`,
    env: agentEnvironment(),
    settingSources: [],
    strictMcpConfig: true,
    tools,
    allowedTools: [...tools, ...teamTools],
    permissionMode: "dontAsk",
    settingsDelivery: "initialize",
    settings: { forceLoginMethod: "claudeai", fastMode: false },
    managedSettings: {
      availableModels: [model],
      availableModelsMatch: "exact",
      enforceAvailableModels: true,
      deniedModels: ["fable"],
    },
  };
}
