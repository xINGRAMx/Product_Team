import { getDatabase } from "@/db/client";
import { createTeam, type Team } from "./team";

// Next.js reloads modules in development, so the team lives on globalThis.
const store = globalThis as typeof globalThis & { appTeam?: Team };

export function getTeam(): Team {
  store.appTeam ??= createTeam(getDatabase());
  return store.appTeam;
}
