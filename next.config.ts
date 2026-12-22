import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Starts Claude Code as a separate program, so it can't be bundled.
  serverExternalPackages: ["@anthropic-ai/claude-agent-sdk"],
  // CLAUDE.md already points agents to the bundled Next.js docs.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
