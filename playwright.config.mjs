import { defineConfig, devices } from "@playwright/test"

export default defineConfig({
  testDir: "./browser-tests",
  testMatch: "**/*.pw.ts",
  timeout: 30_000,
  fullyParallel: true,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    browserName: "chromium",
    baseURL: "http://127.0.0.1:4173",
    headless: true,
  },
  webServer: {
    command: "pnpm dev --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173/demo/",
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
  },
})
