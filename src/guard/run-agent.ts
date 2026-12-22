import { readFileSync } from "node:fs";
import path from "node:path";
import {
  type AccountInfo,
  type HookCallback,
  type McpSdkServerConfigWithInstance,
  type Query,
  query,
  type SDKMessage,
  type SDKUserMessage,
} from "@anthropic-ai/claude-agent-sdk";
import { lockedOptions, pmToolServer, type RoleId } from "./policy";
import { refuseTool } from "./tools";

export type FailureKind =
  | "signed-out"
  | "not-subscription"
  | "limit"
  | "cap"
  | "lost-session"
  | "failed";

export class AgentError extends Error {
  constructor(
    readonly kind: FailureKind,
    message: string,
    /** How much of the size cap the run had used. */
    readonly size = 0,
    /** When the subscription's limit resets, if known. */
    readonly resetsAt?: Date,
  ) {
    super(message);
    this.name = "AgentError";
  }
}

export type AgentRun = {
  role: RoleId;
  message: string;
  /** The current product's folder, the only one the agent can read. */
  folder: string;
  /** The most this run may use, in the same unit as `size` below. */
  cap: number;
  /** Continues an earlier conversation. */
  session?: string | null;
  teamTools?: McpSdkServerConfigWithInstance;
  signal?: AbortSignal;
};

export type AgentResult = {
  text: string;
  session: string;
  /**
   * Claude Code's estimate of the run at API list prices. Nothing is billed on
   * a subscription. The app uses it only to compare the size of runs.
   */
  size: number;
};

/** The only way to start an agent. Every agent gets the same locked rules. */
export async function runAgent(
  { role, message, folder, cap, session, teamTools, signal }: AgentRun,
  start: typeof query = query,
): Promise<AgentResult> {
  signal?.throwIfAborted();
  const controller = new AbortController();
  const stop = () => controller.abort();
  signal?.addEventListener("abort", stop, { once: true });

  const checkTool: HookCallback = async (input) => {
    if (input.hook_event_name !== "PreToolUse") return {};
    let reason: string | null;
    try {
      reason = refuseTool(role, folder, input.tool_name, input.tool_input);
    } catch {
      reason = "This call couldn't be checked.";
    }
    return reason === null ? {} : deny(reason);
  };

  // Nothing is sent until the sign-in is known to be the subscription.
  const signInChecked = Promise.withResolvers<void>();
  const finished = Promise.withResolvers<void>();
  async function* prompt(): AsyncGenerator<SDKUserMessage> {
    await signInChecked.promise;
    yield {
      type: "user",
      parent_tool_use_id: null,
      message: {
        role: "user",
        // A message that starts with "/" would run as a Claude Code command.
        content: `New message:\n\n${message}`,
      },
    };
    // Ending the input early would cut the agent off from its tools.
    await finished.promise;
  }

  let events: Query | undefined;
  let failure: AgentError | undefined;
  try {
    events = start({
      prompt: prompt(),
      options: {
        ...lockedOptions(role),
        systemPrompt: `${instructions("rules")}\n\n${instructions(role)}`,
        cwd: folder,
        resume: session ?? undefined,
        maxBudgetUsd: cap,
        mcpServers: teamTools ? { [pmToolServer]: teamTools } : {},
        hooks: { PreToolUse: [{ hooks: [checkTool] }] },
        abortController: controller,
      },
    });
    requireSubscription(await events.accountInfo());
    signInChecked.resolve();

    for await (const event of events) {
      failure = findFailure(event) ?? failure;
      if (event.type !== "result") continue;

      const size = event.total_cost_usd;
      if (event.subtype === "success" && !event.is_error) {
        return { text: event.result, session: event.session_id, size };
      }
      if (event.subtype === "error_max_budget_usd") {
        throw new AgentError("cap", "The run reached its size cap.", size);
      }
      const details =
        event.subtype === "success" ? event.result : event.errors.join("\n");
      throw new AgentError(
        failure?.kind ?? kindOf(details),
        failure?.message ?? details,
        size,
        failure?.resetsAt,
      );
    }
    throw failure ?? new Error("The agent ended without a result.");
  } catch (error) {
    signal?.throwIfAborted();
    if (error instanceof AgentError) throw error;
    if (failure) throw failure;
    const details = error instanceof Error ? error.message : String(error);
    throw new AgentError(kindOf(details), details);
  } finally {
    signal?.removeEventListener("abort", stop);
    finished.resolve();
    // Also ends Claude Code when nothing was sent to it.
    events?.close();
  }
}

function instructions(name: RoleId | "rules") {
  return readFileSync(path.join(process.cwd(), "agents", `${name}.md`), "utf8");
}

function kindOf(details: string): FailureKind {
  return /no conversation found/i.test(details) ? "lost-session" : "failed";
}

/** Refuses an API key or another provider, which would be billed per use. */
function requireSubscription(account: AccountInfo) {
  const { apiProvider, apiKeySource = "none", tokenSource } = account;
  if (apiProvider !== "firstParty" || apiKeySource !== "none") {
    throw new AgentError(
      "not-subscription",
      "Claude Code isn't set up with a subscription sign-in.",
    );
  }
  if (tokenSource === "none") {
    throw new AgentError("signed-out", "Claude Code is signed out.");
  }
}

function findFailure(event: SDKMessage): AgentError | undefined {
  if (
    event.type === "rate_limit_event" &&
    event.rate_limit_info.status === "rejected"
  ) {
    const { resetsAt } = event.rate_limit_info;
    return new AgentError(
      "limit",
      "The plan's limit is reached.",
      0,
      resetsAt ? new Date(resetsAt * 1000) : undefined,
    );
  }
  if (event.type === "assistant") {
    if (event.error === "authentication_failed") {
      return new AgentError("signed-out", "Claude Code is signed out.");
    }
    if (event.error === "rate_limit") {
      return new AgentError("limit", "The plan's limit is reached.");
    }
  }
}

function deny(reason: string) {
  return {
    hookSpecificOutput: {
      hookEventName: "PreToolUse" as const,
      permissionDecision: "deny" as const,
      permissionDecisionReason: reason,
    },
  };
}
