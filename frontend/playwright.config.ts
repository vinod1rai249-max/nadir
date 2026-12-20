import { defineConfig, devices } from "@playwright/test";

// Both projects run against tests/nadir_server.py: the real app with fixture feeds, no network,
// server clock pinned to 2026-12-26. The browser clock is pinned inside the specs (e2e/flows.ts).
export default defineConfig({
  testDir: "./e2e",
  timeout: 45000,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:8765",
    timezoneId: "America/New_York",
    locale: "en-US",
    trace: "retain-on-failure",
    launchOptions: process.env.NADIR_CHROME ? { executablePath: process.env.NADIR_CHROME } : {},
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testMatch: /desktop\.spec\.ts$/ },
    { name: "mobile", use: { ...devices["Pixel 7"], defaultBrowserType: "chromium" }, testMatch: /mobile\.spec\.ts$/ },
  ],
  webServer: {
    command: process.env.NADIR_TEST_PYTHON
      ? '"' + process.env.NADIR_TEST_PYTHON + '" tests/nadir_server.py 8765'
      : "uv run python tests/nadir_server.py 8765",
    cwd: "..",
    url: "http://127.0.0.1:8765/api/v1/health",
    timeout: 180000, // generous: Python imports are slow on a busy Windows machine
    reuseExistingServer: false,
  },
});
