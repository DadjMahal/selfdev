import { baseUrlOf, expect, test } from "./fixtures";

/**
 * Перший запуск (T-121): у сценарії `empty` «Сьогодні» показує три кроки,
 * кожен працює на місці, а пропуск запамʼятовується.
 */
test.describe("перший запуск", () => {
  test("кроки видно, пропуск запамʼятовується", async ({ page, context }, testInfo) => {
    await context.addCookies([
      { name: "mock-scenario", value: "empty", url: baseUrlOf(testInfo) },
    ]);
    await page.goto("/today");
    const card = page.locator("[data-onboarding]");
    await expect(card).toBeVisible();

    await expect(card.locator("ol li")).toHaveCount(3);

    await card.getByRole("button", { name: /Пропустити/ }).click();
    await expect(card).toHaveCount(0);

    await page.reload();
    await expect(card).toHaveCount(0);
  });
});
