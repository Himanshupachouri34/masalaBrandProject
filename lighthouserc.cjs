/**
 * Speed check (task 6.1). Runs Lighthouse on the key pages with its
 * default mobile profile: a mid-range Android phone on simulated 4G
 * (150 ms round trip, 1.6 Mbps, 4x slower CPU).
 *
 * Targets (Tech Lead's proposal, question 7 to the PM team):
 * - main content shown (Largest Contentful Paint) within 2.5 s
 * - page usable (Time to Interactive) within 3 s
 * A page that misses either fails the check.
 *
 * Run locally: npm run build, then npm run speed (needs the seeded
 * database from npm run setup, and Playwright's Chromium, which
 * scripts/speed.mjs passes to Lighthouse as CHROME_PATH). CI runs it on
 * every pull request.
 *
 * Add each key page here as it is built: product (1.1), combo (2.2),
 * cart (2.1).
 */
const BASE = process.env.SPEED_BASE_URL ?? "http://localhost:3000";

const KEY_PAGES = ["/en", "/hi"];

module.exports = {
  ci: {
    collect: {
      url: KEY_PAGES.map((path) => `${BASE}${path}`),
      startServerCommand: process.env.SPEED_BASE_URL ? undefined : "npm run start",
      startServerReadyPattern: "Ready",
      startServerReadyTimeout: 60000,
      // Median of 3 runs, so one slow run doesn't fail a pull request.
      numberOfRuns: 3,
      settings: {
        // Lighthouse's default mobile profile, spelled out so it can't drift.
        formFactor: "mobile",
        throttlingMethod: "simulate",
        throttling: { rttMs: 150, throughputKbps: 1638.4, cpuSlowdownMultiplier: 4 },
        screenEmulation: { mobile: true, width: 360, height: 800, deviceScaleFactor: 2.625, disabled: false },
        onlyCategories: ["performance"],
        chromeFlags: "--no-sandbox --headless=new",
      },
    },
    assert: {
      assertions: {
        "largest-contentful-paint": ["error", { maxNumericValue: 2500, aggregationMethod: "median-run" }],
        interactive: ["error", { maxNumericValue: 3000, aggregationMethod: "median-run" }],
        // Images: compressed, in a modern format and sized for the screen
        // (Lighthouse 13 checks all three in one "image delivery" insight).
        "image-delivery-insight": "error",
        "unsized-images": "error",
        // The main picture is found early and not lazy loaded.
        "lcp-discovery-insight": "error",
        // Fonts show text while they load (the Devanagari subset comes in F2).
        "font-display-insight": "error",
        // Lazy loading below the fold has no Lighthouse 13 audit; next/image
        // does it by default (see the README's speed rules).
        // Early warnings, not failures.
        "total-blocking-time": ["warn", { maxNumericValue: 300, aggregationMethod: "median-run" }],
        "cumulative-layout-shift": ["warn", { maxNumericValue: 0.1, aggregationMethod: "median-run" }],
        "total-byte-weight": ["warn", { maxNumericValue: 1000000 }],
      },
    },
    upload: {
      // Reports stay on the runner (attached to the CI run); nothing is
      // sent to a public report server.
      target: "filesystem",
      outputDir: ".lighthouseci",
    },
  },
};
