import { defineConfig } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://web:3000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  // Знімки на CI-раннері повільніші: даємо запас і один повтор.
  timeout: 120_000,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "off",
    video: "off",
    screenshot: "off",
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
