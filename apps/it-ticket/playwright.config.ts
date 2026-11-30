import { defineConfig, devices } from "@playwright/test";

// A real PORT env var overrides this default (e.g. if 3101 is already taken by
// something else on this machine) - same reasoning as apps/it-ticket/package.json's
// "dev" script (see scripts/dev-with-port.ts's doc comment). No wrapper script needed
// here unlike that case - this file is real TypeScript, so the fallback is a plain JS
// expression, not something requiring shell-specific syntax.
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
    // Must match the real route - this app now serves everything under its
    // "/it-ticket" basePath (see base-path.generated.js), so the root "/" 404s.
    url: `http://localhost:${PORT}/it-ticket`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
