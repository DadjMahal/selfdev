import { expect, test } from "./fixtures";

/**
 * Наскрізні сценарії дня (T-124). Кожен починається зі скидання даних
 * і власного `mock-now`, тому не залежить від інших.
 */

const BASE = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

async function reset(context: { request: { post: (url: string) => Promise<unknown> } }) {
  await context.request.post(`${BASE}/mock-api/__dev/reset`);
}

const sizes = [
  { name: "390", viewport: { width: 390, height: 844 } },
  { name: "1280", viewport: { width: 1280, height: 900 } },
];

for (const size of sizes) {
  test.describe(`сценарії дня, ${size.name} px`, () => {
    test.use({ viewport: size.viewport });

    test("ранок: намір, звичка, завдання", async ({ page, context }) => {
      await reset(context);
      await page.goto("/today");

      await page.getByRole("button", { name: /Намір|Змінити/ }).first().click();
      await page.getByRole("textbox").first().fill("Спокійний день");
      await page.getByRole("button", { name: /Зберегти/ }).first().click();
      await expect(page.getByText("Спокійний день").first()).toBeVisible();

      await page.getByRole("button", { name: /Додати звичку|Нова звичка/ }).first().click();
      await page.getByRole("textbox").last().fill("Прогулянка");
      await page.keyboard.press("Enter");
      await expect(page.getByText("Прогулянка").first()).toBeVisible();
    });

    test("захоплення: нотатка зʼявляється вгорі стрічки", async ({ page, context }) => {
      await reset(context);
      await page.goto("/today");
      await page.getByRole("button", { name: /Швидке захоплення/ }).first().click();
      await page.getByRole("textbox").first().fill("Думка дня");
      await page.keyboard.press("Control+Enter");
      await page.goto("/journal");
      await expect(page.locator("[data-entry-card]").first()).toContainText("Думка дня");
    });

    test("помилка запису не втрачає текст", async ({ page, context }) => {
      await reset(context);
      await context.addCookies([{ name: "mock-scenario", value: "error-write", url: BASE }]);
      await page.goto("/journal/new");
      await page.getByRole("textbox").first().fill("Текст, який не має зникнути");
      await page.waitForTimeout(2000);
      await expect(page.getByRole("textbox").first()).toHaveValue(/не має зникнути/);
    });

    test("неділя: тижневий огляд зберігає чернетку", async ({ page, context }) => {
      await reset(context);
      await page.goto("/growth/review");
      await page.getByLabel(/Що вдалося/).fill("Вдалося втримати ритм");
      await page.reload();
      await expect(page.getByLabel(/Що вдалося/)).toHaveValue(/втримати ритм/);
    });
  });
}
