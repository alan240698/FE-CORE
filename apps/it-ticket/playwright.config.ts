import { defineConfig, devices } from "@playwright/test";

// PORT env var overrides the default (e.g. when 3101 is taken).
const PORT = process.env.PORT ? Number(process.env.PORT) : 3101;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm exec next dev -p ${PORT}`,
    // The health route: public (pages redirect to the sign-in page) and inside the basePath.
    url: `http://localhost:${PORT}/it-ticket/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
