#!/usr/bin/env node
/**
 * npm run speed: Lighthouse speed check (task 6.1).
 *
 * Lighthouse needs Chrome. We use the Chromium that Playwright already
 * installs (npx playwright install chromium) instead of downloading
 * another browser. Set CHROME_PATH yourself to use a different Chrome.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { chromium } from "@playwright/test";

if (!process.env.CHROME_PATH) {
  const path = chromium.executablePath();
  if (!existsSync(path)) {
    console.error(
      "Playwright's Chromium isn't installed. Run `npx playwright install chromium` once, or set CHROME_PATH.",
    );
    process.exit(1);
  }
  process.env.CHROME_PATH = path;
}
console.log(`Speed check using Chrome at ${process.env.CHROME_PATH}`);

const result = spawnSync("lhci", ["autorun", "--config=lighthouserc.cjs"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: process.env,
});
process.exit(result.status ?? 1);
