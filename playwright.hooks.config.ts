import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests that use the test hooks (POST /api/test/pay, APP_NOW).
 * Run with: npm run test:e2e:hooks
 *
 * The hooks are always off when NODE_ENV is "production", so this config
 * runs against the development server (`next dev`) with E2E_TEST_HOOKS=1.
 * The main config (playwright.config.ts) stays the smoke test: a
 * production build, with no hooks.
 *
 * It uses its own port, so it never reuses a production server that is
 * already running on 3000.
 */
const PORT = Number(process.env.HOOKS_PORT ?? 3100);
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "tests/e2e-hooks",
  // These tests share one database and one clock, so they run one at a time.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "mobile-chrome-hooks",
      use: { ...devices["Pixel 7"], viewport: { width: 360, height: 800 } },
    },
  ],
  webServer: {
    command: `npx next dev --port ${PORT}`,
    env: {
      NODE_ENV: "development",
      E2E_TEST_HOOKS: "1",
      PAYMENT_PROVIDER: "mock",
      // Set APP_NOW in your shell to run the suite at a given date.
      APP_NOW: process.env.APP_NOW ?? "",
    },
    url: baseURL,
    reuseExistingServer: false,
    // The dev server compiles pages on first visit, so allow longer.
    timeout: 180_000,
  },
});
