import { test, expect } from "./fixtures";

test.describe("/journal не падає на повільній відповіді (T-135)", () => {
  test("відповідь «Сьогодні» затримана на 1500 мс", async ({ page }) => {
    await page.route("**/mock-api/v1/today**", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });
    await page.goto("/journal");
    await expect(page.locator("h1")).toHaveText(/^[А-ЯІЇЄ][а-яіїє]+$/);
    await expect(page.locator("[data-entry-card]").first()).toBeVisible({ timeout: 10_000 });
  });
});

test.describe("межа помилок (T-135)", () => {
  // Саме цей блок перевіряє межу, тому перевірка здоров'я сторінки тут вимкнена.
  test.use({ allowErrorBoundary: true });

  test("службова сторінка показує межу з текстом зі словника", async ({ page }) => {
    await page.goto("/service/crash");
    const boundary = page.locator("[data-error-boundary]");
    await expect(boundary).toBeVisible();
    await expect(boundary.getByRole("heading")).toBeVisible();
  });
});
