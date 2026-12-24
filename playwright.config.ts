import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3000);
const baseURL = `http://localhost:${PORT}`;

/**
 * End-to-end tests run on a phone-sized screen first, because most
 * customers shop on mobile. Checkout tests (task 2.x) go in tests/e2e.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "mobile-chrome",
      // Pixel 7 profile, narrowed to the 360 px minimum the design targets.
      use: { ...devices["Pixel 7"], viewport: { width: 360, height: 800 } },
    },
  ],
  webServer: {
    command: `npm run start -- --port ${PORT}`,
    // Browser tests always use the mock payment gateway, so they need no
    // Razorpay keys even if a developer's .env says "razorpay".
    env: { PAYMENT_PROVIDER: "mock" },
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
