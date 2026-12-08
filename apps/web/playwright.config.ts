import { defineConfig } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://web:3000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  workers: 1,
  reporter: process.env.CI
    ? [["github"], ["list"], ["html", { open: "never", outputFolder: "playwright-report" }]]
    : [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    video: "off",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "e2e",
      testIgnore: /screens\.spec\.ts/,
      use: { viewport: { width: 1280, height: 900 } },
    },
    {
      // Знімки для рев'ю ліда: 27 маршрутів × 2 теми × 2 ширини.
      name: "screens",
      testMatch: /screens\.spec\.ts/,
    },
  ],
});
