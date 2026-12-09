import { test, expect } from "./fixtures";

test.describe("межа помилок і повільні відповіді (T-135)", () => {
  test("службова сторінка показує межу з текстом зі словника", async ({
    page,
  }, testInfo) => {
    testInfo.annotations.push({ type: "allowErrorBoundary", description: "перевіряємо саму межу" });
    await page.goto("/_service/crash");
    const boundary = page.locator("[data-error-boundary]");
    await expect(boundary).toBeVisible();
    await expect(boundary.getByRole("heading")).toBeVisible();
  });

  test("/journal не падає, коли відповідь «Сьогодні» затримана", async ({ page }) => {
    await page.route("**/mock-api/v1/today**", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });
    await page.goto("/journal");
    await expect(page.locator("h1")).toHaveText(/Щоденник/);
    await expect(page.locator("article, [data-entry-card]").first()).toBeVisible({ timeout: 10_000 });
  });
});
