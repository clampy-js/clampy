import { defineConfig, devices } from "@playwright/test"

const browserProjects = [
  { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  { name: "firefox", use: { ...devices["Desktop Firefox"] } },
  { name: "webkit", use: { ...devices["Desktop Safari"] } },
]

export default defineConfig({
  testDir: "./browser-tests",
  testMatch: "**/*.pw.ts",
  timeout: 60_000,
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4173",
    headless: true,
  },
  projects: browserProjects,
  webServer: {
    command: "pnpm dev --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173/demo/",
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
  },
})
