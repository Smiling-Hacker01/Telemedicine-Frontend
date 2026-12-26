import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end journeys against a running backend (seeded) and this app.
 * Start both first (a production build: `npm run build && npm start`), or
 * set E2E_BASE_URL to a deployed frontend. The setup project signs each role
 * in once; admin journeys need E2E_ADMIN_TOTP_SECRET.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3001",
    trace: "retain-on-failure",
  },
  // Each page check runs a full accessibility scan; give a cold server time.
  timeout: 60_000,
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
      dependencies: ["setup"],
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } },
      dependencies: ["setup"],
    },
  ],
});
