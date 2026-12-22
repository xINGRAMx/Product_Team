import { execFile } from "node:child_process";
import { existsSync, renameSync, rmSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { dataFolder } from "@/db/client";

export type Repo = { name: string; url: string; folder: string };

/** Reads a GitHub repo address, or returns null if it isn't one. */
export function parseRepo(text: string): Repo | null {
  const match =
    /^(?:https:\/\/)?(?:www\.)?github\.com\/([a-z\d-]+)\/([\w.-]+?)(?:\.git)?\/?$/i.exec(
      text.trim(),
    );
  const [, owner, name] = match ?? [];
  if (!owner || !name || /^\.+$/.test(name)) return null;
  return {
    name,
    // GitHub ignores case, so one repo must not become two products.
    url: `https://github.com/${owner}/${name}`.toLowerCase(),
    folder: `${owner}__${name}`.toLowerCase(),
  };
}

/** Copies the repo to this computer, with the user's own Git sign-in. */
export async function downloadRepo(url: string, folder: string) {
  if (existsSync(folder)) return;
  // A copy that fails halfway must not look finished.
  const unfinished = `${folder}.unfinished`;
  rmSync(unfinished, { recursive: true, force: true });
  await promisify(execFile)("git", ["clone", "--", url, unfinished], {
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
    timeout: 5 * 60_000,
  });
  renameSync(unfinished, folder);
}

export const productsFolder = () => path.join(dataFolder(), "products");
