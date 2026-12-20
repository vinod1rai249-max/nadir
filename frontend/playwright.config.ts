import { defineConfig, devices } from "@playwright/test";

// Both projects run against tests/nadir_server.py: the real app with fixture feeds, no network,
// server clock pinned to 2026-12-26. The browser clock is pinned inside the specs (e2e/flows.ts).
export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  workers: 1,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:8765", timezoneId: "America/New_York", locale: "en-US" },
  webServer: {
    command: "uv run python tests/nadir_server.py 8765",
    cwd: "..",
    url: "http://127.0.0.1:8765/api/v1/health",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testMatch: /.*\.desktop\.spec\.ts/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /.*\.mobile\.spec\.ts/ },
  ],
});
