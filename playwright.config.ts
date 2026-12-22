import { defineConfig, devices } from "@playwright/test";

const url = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: Boolean(process.env.CI),
  use: {
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 960 },
    baseURL: url,
    launchOptions: {
      // Set this to use a Chromium that is already installed.
      executablePath: process.env.CHROMIUM_PATH || undefined,
    },
  },
  webServer: {
    command: "npm run build && npm run start -- --port 3100",
    url,
    timeout: 180_000,
    env: { DATABASE_FILE: "test-results/e2e.db" },
  },
});
