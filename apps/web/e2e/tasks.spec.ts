import { baseUrlOf, expect, test } from "./fixtures";

/**
 * Завдання (T-144): швидке додавання в групі, перенесення в картці,
 * виконання й повернення, клавіші поза полем введення.
 * Кожен тест починається зі скидання демо-даних.
 */

const TITLE = "Продзвонити в банк";

test.beforeEach(async ({ context }, testInfo) => {
  /* Час зафіксовано: тест оперує групами «сьогодні/тиждень», тому доба не має впливати. */
  await context.addCookies([
    { name: "mock-now", value: "2026-12-12T09:00:00Z", url: baseUrlOf(testInfo) },
  ]);
  await context.request.post(`${baseUrlOf(testInfo)}/mock-api/__dev/reset`);
});

test("додати в «Цього тижня», перенести на сьогодні, виконати й повернути", async ({ page }) => {
  await page.goto("/growth/tasks");

  const week = page.locator("[data-testid='tasks-group-week']");
  await week.getByPlaceholder("Що зробити?").fill(TITLE);
  await week.getByPlaceholder("Що зробити?").press("Enter");
  await expect(week.getByText(TITLE)).toBeVisible();

  /* Картка відкривається дотиком по рядку; переносимо на сьогодні. */
  await week.getByText(TITLE).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Сьогодні", exact: true }).click();
  await expect(dialog).toBeHidden();

  const today = page.locator("[data-testid='tasks-group-today']");
  await expect(today.getByText(TITLE)).toBeVisible();

  /* Виконане переїжджає у згорнуту групу «Виконано». */
  await today.getByRole("checkbox", { name: TITLE }).click();
  await expect(today.getByText(TITLE)).toHaveCount(0);

  await page.getByRole("button", { name: "Показати", exact: true }).click();
  const doneRow = page.getByRole("checkbox", { name: TITLE });
  await expect(doneRow).toBeChecked();

  /* І повертається назад у «Сьогодні». */
  await doneRow.click();
  await expect(today.getByText(TITLE)).toBeVisible();
});

test("клавіша N веде до швидкого додавання, пробіл відмічає вибране", async ({ page }) => {
  await page.goto("/growth/tasks");
  /* Клавіша має сенс, коли список уже на екрані. */
  await expect(page.locator("[data-testid='tasks-group-today']")).toBeVisible();

  await page.keyboard.press("n");
  const input = page.getByPlaceholder("Що зробити?").first();
  await expect(input).toBeFocused();

  await page.keyboard.type("Перевірити клавіші");
  await page.keyboard.press("Enter");
  const row = page.locator("[data-task-row]").filter({ hasText: "Перевірити клавіші" });
  await expect(row).toBeVisible();

  /* Стрілки й пробіл діють на вибраному рядку, а не в полі введення. */
  await row.focus();
  await page.keyboard.press(" ");
  const check = page.getByRole("checkbox", { name: "Перевірити клавіші" });
  await expect(check).toBeChecked();
});
