import { realpathSync } from "node:fs";
import path from "node:path";
import { type RoleId, roles } from "./policy";

const accountSites = ["claude.ai", "claude.com", "anthropic.com"];

/** Says why an agent may not make this tool call, or null if it may. */
export function refuseTool(
  role: RoleId,
  folder: string,
  tool: string,
  input: unknown,
): string | null {
  const { tools, teamTools } = roles[role];
  if (teamTools.includes(tool)) return null;
  if (!tools.includes(tool)) return `${tool} isn't available to this agent.`;

  const values = (input ?? {}) as Record<string, unknown>;
  switch (tool) {
    case "WebSearch":
      return null;
    case "WebFetch":
      return isAccountSite(values.url)
        ? "Claude account, billing and usage pages are off limits."
        : null;
    case "Read":
      return isInside(folder, values.file_path) ? null : outside;
    case "Grep":
      return isInside(folder, values.path ?? ".") ? null : outside;
    case "Glob":
      return isInside(folder, values.path ?? ".") &&
        isInside(folder, values.pattern)
        ? null
        : outside;
    default:
      return `${tool} has no safety rule yet.`;
  }
}

const outside = "Agents can only read files in the current product's folder.";

/** A URL that can't be read counts as an account site. */
function isAccountSite(url: unknown): boolean {
  if (typeof url !== "string" || !URL.canParse(url)) return true;
  const host = new URL(url).hostname.replace(/\.$/, "");
  return accountSites.some(
    (site) => host === site || host.endsWith(`.${site}`),
  );
}

function isInside(folder: string, target: unknown): boolean {
  if (typeof target !== "string") return false;
  // "~" is the home folder, where the Claude sign-in is stored.
  if (target.startsWith("~")) return false;
  if (target.split(/[\\/]/).includes("..")) return false;
  const root = realpathSync(folder);
  const relative = path.relative(root, followLinks(path.resolve(root, target)));
  return !relative.startsWith("..") && !path.isAbsolute(relative);
}

/** Resolves links in the part of the path that exists. */
function followLinks(target: string): string {
  try {
    return realpathSync(target);
  } catch {
    const parent = path.dirname(target);
    return parent === target
      ? target
      : path.join(
          /* turbopackIgnore: true */ followLinks(parent),
          path.basename(target),
        );
  }
}
