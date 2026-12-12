import { baseUrlOf, expect, test } from "./fixtures";

/**
 * Лишки стрічки і «Сьогодні» (T-146): намір дня рядком у стрічці, фільтри
 * панеллю на телефоні, повернення прокрутки, приховування порад.
 */

test.beforeEach(async ({ context }, testInfo) => {
  await context.request.post(`${baseUrlOf(testInfo)}/mock-api/__dev/reset`);
});

test("намір дня видно рядком у стрічці", async ({ page }) => {
  await page.goto("/today");
  /* Якщо намір уже стоїть (наприклад, після попереднього запуску), спершу «Редагувати». */
  const edit = page.getByRole("button", { name: "Редагувати" });
  if (await edit.count()) await edit.first().click();
  await page.locator("#intent-input").fill("Спокійний день без поспіху");
  const saved = page.waitForResponse(
    (response) => response.url().includes("/journal/entries") && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Зберегти" }).first().click();
  await saved;

  await page.goto("/journal");
  await expect(page.getByTestId("feed-intent")).toContainText("Спокійний день без поспіху");
});

test("на телефоні фільтри живуть у панелі", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/journal");

  const open = page.getByRole("button", { name: "Фільтри" });
  await expect(open).toBeVisible();
  await open.click();

  const panel = page.getByRole("dialog");
  await expect(panel).toBeVisible();
  await expect(panel.getByLabel("Теги")).toBeVisible();
  await panel.getByLabel("Теги").fill("подяка");
  await expect(page).toHaveURL(/tag=/);
});

test("прокрутка стрічки повертається після запису", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto("/journal");
  await expect(page.locator("[data-entry-card]").first()).toBeVisible();

  await page.evaluate(() => window.scrollTo(0, 700));
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(300);

  const firstCard = page.locator("[data-entry-card] a").first();
  await firstCard.click();
  await expect(page).toHaveURL(/\/journal\/[A-Z0-9]+/);
  await page.goBack();
  await expect(page.locator("[data-entry-card]").first()).toBeVisible();
  await expect.poll(async () => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
});

test("поради у «Сьогодні» ховаються й повертаються", async ({ page }) => {
  await page.goto("/today");
  const hide = page.getByRole("button", { name: "Приховати поради" });
  await expect(hide).toBeVisible();
  await hide.click();
  await expect(page.getByRole("button", { name: "Показати поради" })).toBeVisible();
  await page.getByRole("button", { name: "Показати поради" }).click();
  await expect(page.getByRole("button", { name: "Приховати поради" })).toBeVisible();
});
