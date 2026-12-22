/**
 * The only variables an agent process gets from this computer. Everything else
 * is left out, above all API keys, tokens and other provider settings, because
 * Claude Code would use those instead of the subscription and bill per use.
 */
const allowed = new Set([
  // Finding programs and folders
  "PATH",
  "PATHEXT",
  "HOME",
  "USERPROFILE",
  "HOMEDRIVE",
  "HOMEPATH",
  "USERNAME",
  "USER",
  "APPDATA",
  "LOCALAPPDATA",
  "PROGRAMDATA",
  "PROGRAMFILES",
  "PROGRAMFILES(X86)",
  "SYSTEMROOT",
  "SYSTEMDRIVE",
  "WINDIR",
  "COMSPEC",
  "SHELL",
  "TEMP",
  "TMP",
  "TMPDIR",
  "LANG",
  "TZ",
  // Reaching the internet through a proxy
  "HTTP_PROXY",
  "HTTPS_PROXY",
  "NO_PROXY",
  "NODE_EXTRA_CA_CERTS",
  // Where the subscription sign-in is stored, and Git Bash on Windows
  "CLAUDE_CONFIG_DIR",
  "CLAUDE_CODE_GIT_BASH_PATH",
]);

export function agentEnvironment(
  source: Record<string, string | undefined> = process.env,
): Record<string, string | undefined> {
  const kept = Object.entries(source).filter(([name]) =>
    // Windows ignores case in variable names.
    allowed.has(name.toUpperCase()),
  );
  return {
    ...Object.fromEntries(kept),
    // Fast mode is billed to usage credits.
    CLAUDE_CODE_DISABLE_FAST_MODE: "1",
    // Fail instead of switching to a model we didn't choose.
    CLAUDE_CODE_DISABLE_MODEL_ACCESS_FALLBACK: "1",
    // The app keeps what the team needs to remember.
    CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1",
  };
}
