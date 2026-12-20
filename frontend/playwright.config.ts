import { defineConfig, devices } from "@playwright/test";

// Task 17 fills in the offline server (tests/nadir_server.py) and the two projects.
export default defineConfig({
  testDir: "e2e",
  use: { baseURL: "http://127.0.0.1:8765" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] }, testMatch: /.*\.desktop\.spec\.ts/ }],
});
