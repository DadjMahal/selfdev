import { baseUrlOf, expect, test } from "./fixtures";

/**
 * Підсумки щоденника (T-145, T-203): крок назад змінює період і числа,
 * порівняння показує записи, слова й настрій, тег веде у стрічку з фільтром.
 * Порожній період перевіряється окремим тестом із демо-станом «порожньо».
 */

test.beforeEach(async ({ context }, testInfo) => {
  await context.request.post(`${baseUrlOf(testInfo)}/mock-api/__dev/reset`);
});

test("попередній тиждень — інший період, порівняння з трьома числами", async ({ page }) => {
  await page.goto("/journal/summary");
  const period = page.getByTestId("summary-period");
  await expect(period).toBeVisible();
  const before = await period.getAttribute("data-period");

  await page.getByRole("button", { name: "Назад" }).click();
  await expect.poll(async () => period.getAttribute("data-period")).not.toBe(before);

  /* Числа на екрані мають дорівнювати відповіді сервера для показаного періоду. */
  const shown = ((await period.getAttribute("data-period")) ?? "").split("/");
  const response = await page.request.get(
    `/mock-api/v1/journal/summary?from=${shown[0] ?? ""}&to=${shown[1] ?? ""}`,
  );
  const body = (await response.json()) as { data: { entries_count: number } };
  await expect(page.getByTestId("summary-entries")).toHaveText(String(body.data.entries_count));

  /* Порівняння: три рядки, без відсотків і без кольору-оцінки. */
  const compare = page.getByTestId("summary-compare");
  await expect(compare).toContainText("Записи");
  await expect(compare).toContainText("Слова");
  await expect(compare).toContainText("Настрій");

  /* Тег із підсумків відкриває стрічку з тим самим фільтром. */
  const tag = page.locator("a[href^='/journal?tag=']").first();
  await expect(tag).toBeVisible();
  const tagName = (await tag.innerText()).split(" · ")[0]?.replace("#", "") ?? "";
  await tag.click();
  await expect(page).toHaveURL(/\/journal\?tag=/);
  await expect(page.locator("#d-tag")).toHaveValue(tagName);
  await expect(page.getByText(/Знайдено/)).toBeVisible();
});

test("порожній період має власний стан", async ({ page, context }, testInfo) => {
  const base = baseUrlOf(testInfo);
  await context.addCookies([{ name: "mock-scenario", value: "empty", url: base }]);
  await page.goto("/journal/summary");
  await expect(page.getByText("У цьому періоді записів немає.")).toBeVisible();
});

test("графік настрою має таблицю для читача екрана", async ({ page }) => {
  await page.goto("/journal/summary");
  await expect(page.getByTestId("mood-chart")).toBeVisible();
  await page.getByText("Таблиця настрою").click();
  const table = page.getByRole("table");
  await expect(table).toBeVisible();
  await expect(table.getByRole("columnheader", { name: "Дата" })).toBeVisible();
});
