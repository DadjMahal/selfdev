import { baseUrlOf, expect, test, type Page } from "./fixtures";

/**
 * Цілі (T-143): форма з кроками, напис «0 з 2 кроків» на картці й зміна
 * цього напису після відмітки кроку. Кожен тест починається зі скидання даних.
 */

test.beforeEach(async ({ context }, testInfo) => {
  await context.request.post(`${baseUrlOf(testInfo)}/mock-api/__dev/reset`);
});

const TITLE = "Навчитися плавати";

function card(page: Page) {
  return page.locator("[data-testid^='goal-card-']").filter({ hasText: TITLE });
}

test("створити ціль із двома кроками, відмітити крок — числа на картці змінюються", async ({ page }) => {
  await page.goto("/growth");

  await page.getByRole("button", { name: "Нова ціль" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.locator("#goal-title").fill(TITLE);
  await dialog.locator("#goal-why").fill("Хочу впевнено триматися на воді");

  await dialog.getByRole("button", { name: "Додати крок" }).click();
  await dialog.getByRole("button", { name: "Додати крок" }).click();
  await dialog.getByLabel("Назва кроку 1").fill("Знайти басейн");
  await dialog.getByLabel("Назва кроку 2").fill("Купити окуляри");

  const saved = page.waitForResponse(
    (response) => response.url().endsWith("/growth/goals") && response.request().method() === "POST",
  );
  await dialog.getByRole("button", { name: "Зберегти" }).click();
  await saved;
  await expect(dialog).toBeHidden();

  await expect(card(page)).toBeVisible();
  await expect(card(page)).toContainText("0 з 2 кроків");

  /* Крок відмічаємо на сторінці цілі: там же видно дату й статус. */
  await card(page).getByRole("link", { name: TITLE }).click();
  await expect(page.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
  await expect(page.locator("[data-testid='goal-status']")).toHaveText("Активна");
  await page.getByRole("checkbox", { name: "Знайти басейн" }).click();
  await expect(page.getByRole("checkbox", { name: "Знайти басейн" })).toHaveAttribute(
    "aria-checked",
    "true",
  );

  await page.goto("/growth");
  await expect(card(page)).toContainText("1 з 2 кроків");
});

test("меню цілі ставить на паузу — картка зникає з активних і є в «На паузі»", async ({ page }) => {
  await page.goto("/growth");
  const first = page.locator("[data-testid^='goal-card-']").first();
  await expect(first).toBeVisible();
  const title = (await first.getByRole("link").first().innerText()).trim();

  await first.getByRole("button", { name: /Дії з ціллю/ }).click();
  await page.getByRole("menuitem", { name: "Поставити на паузу" }).click();

  await expect(page.locator("[data-testid^='goal-card-']").filter({ hasText: title })).toHaveCount(0);

  await page.getByRole("button", { name: "На паузі" }).click();
  await expect(page).toHaveURL(/status=paused/);
  await expect(page.locator("[data-testid^='goal-card-']").filter({ hasText: title })).toBeVisible();
});
