import { defineConfig, devices } from "@playwright/test";

/**
 * Settings of the browser tests in browser-tests/. Playwright builds the site, starts it,
 * opens it in a real browser, uses it like a person would, and stops it again.
 */

// Not 3001, so the development site can keep running.
const PORT = 3100;
const ADDRESS = `http://localhost:${PORT}`;

const onGitHub = process.env.CI !== undefined;

// Windows already has Edge, so nothing needs to be downloaded there. Edge, Chrome and
// Opera share one engine, which is called Chromium.
const chromium = {
  ...devices["Desktop Chrome"],
  channel: process.platform === "win32" ? "msedge" : "chromium",
};

const DEMONSTRATION = "demonstration*.spec.ts";

export default defineConfig({
  testDir: "browser-tests",
  fullyParallel: true,
  workers: 2, // More browsers at once are too much for a laptop with 8 GB of memory.
  reporter: [["list"], ["html", { open: "never" }]],

  // GitHub runs a failed test once more and records the second attempt for the report.
  retries: onGitHub ? 1 : 0,
  forbidOnly: onGitHub,

  use: {
    baseURL: ADDRESS,
    // Far away from New York: the replay must show New York time on every computer.
    timezoneId: "Asia/Tokyo",
    screenshot: "only-on-failure",
    trace: "on-first-retry",
  },

  webServer: {
    command: `npm run build && npm run start -- --port ${PORT}`,
    url: ADDRESS,
    timeout: 180_000,
    reuseExistingServer: !onGitHub,
  },

  projects: [
    { name: "chromium", use: chromium, testIgnore: DEMONSTRATION },
    {
      name: "firefox",
      use: devices["Desktop Firefox"],
      testIgnore: DEMONSTRATION,
    },
    {
      name: "webkit", // the engine of Safari
      use: devices["Desktop Safari"],
      testIgnore: DEMONSTRATION,
    },
    // The prepared examples with the real backend, which has to be running. It answers one
    // request at a time, and the first answer after its start can take 15 seconds.
    {
      name: "demonstration",
      use: { ...chromium, viewport: { width: 1440, height: 900 } },
      testMatch: DEMONSTRATION,
      workers: 1,
      timeout: 120_000,
      expect: { timeout: 30_000 },
    },
  ],
});
