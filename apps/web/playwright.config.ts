import { defineConfig, devices } from "@playwright/test";

const PORT = 3107;

// Runs against the production build (`pnpm e2e` builds first).
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      // The local backend that `pnpm backend:setup` prepared.
      command: "pnpm --filter @cv/backend dev",
      url: "http://127.0.0.1:3230/version",
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `pnpm exec next start --port ${PORT}`,
      url: `http://localhost:${PORT}/en`,
      reuseExistingServer: false,
    },
  ],
});
