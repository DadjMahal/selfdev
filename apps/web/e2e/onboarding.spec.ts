import { test, expect } from "./fixtures";

/**
 * Перший запуск (T-121): у сценарії `empty` «Сьогодні» показує три кроки,
 * кожен працює на місці, а пропуск запамʼятовується.
 */
test.describe("перший запуск", () => {
  test("кроки видно, пропуск запамʼятовується", async ({ page, context }) => {
    await context.addCookies([
      { name: "mock-scenario", value: "empty", url: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000" },
    ]);
    await page.goto("/today");
    const card = page.getByText(/Спокійний початок/);
    await expect(card).toBeVisible();

    const steps = page.locator("ol li");
    await expect(steps).toHaveCount(3);

    await page.getByRole("button", { name: /Пропустити/ }).click();
    await expect(card).toHaveCount(0);

    await page.reload();
    await expect(card).toHaveCount(0);
  });
});
