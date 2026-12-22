import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // CLAUDE.md already points agents to the bundled Next.js docs.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
