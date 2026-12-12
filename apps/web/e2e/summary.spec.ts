import { baseUrlOf, expect, test } from "./fixtures";

/**
 * Підсумки щоденника (T-145): крок назад змінює числа, тег веде у стрічку
 * з фільтром, графік настрою має текстову альтернативу.
 */

test.beforeEach(async ({ context }, testInfo) => {
  await context.request.post(`${baseUrlOf(testInfo)}/mock-api/__dev/reset`);
});

test("попередній тиждень — числа інші; тег веде у стрічку з фільтром", async ({ page }) => {
  await page.goto("/journal/summary");
  const entries = page.getByTestId("summary-entries");
  await expect(entries).toBeVisible();

  const period = page.getByTestId("summary-period");
  const before = await period.getAttribute("data-period");

  await page.getByRole("button", { name: "Назад" }).click();
  await expect.poll(async () => period.getAttribute("data-period")).not.toBe(before);

  /* Числа на екрані мають дорівнювати відповіді сервера для показаного періоду —
   * це і є «числа перерахувались», а не просто «щось змінилось». */
  const shown = ((await period.getAttribute("data-period")) ?? "").split("/");
  const response = await page.request.get(
    `/mock-api/v1/journal/summary?from=${shown[0] ?? ""}&to=${shown[1] ?? ""}`,
  );
  const body = (await response.json()) as { data: { entries_count: number } };
  if (body.data.entries_count === 0) {
    await expect(page.getByText("У цьому періоді записів немає.")).toBeVisible();
  } else {
    await expect(entries).toHaveText(String(body.data.entries_count));
  }

  /* Тег із підсумків відкриває стрічку з тим самим фільтром. */
  const tag = page.locator("a[href^='/journal?tag=']").first();
  if (await tag.count()) {
    const tagName = (await tag.innerText()).split(" · ")[0]?.replace("#", "") ?? "";
    await tag.click();
    await expect(page).toHaveURL(/\/journal\?tag=/);
    /* Фільтр застосовано: поле тега в панелі показує той самий тег. */
    await expect(page.locator("#d-tag")).toHaveValue(tagName);
    await expect(page.getByText(/Знайдено/)).toBeVisible();
  }
});

test("графік настрою має таблицю для читача екрана", async ({ page }) => {
  await page.goto("/journal/summary");
  await expect(page.getByTestId("mood-chart")).toBeVisible();
  await page.getByText("Таблиця настрою").click();
  const table = page.getByRole("table");
  await expect(table).toBeVisible();
  await expect(table.getByRole("columnheader", { name: "Дата" })).toBeVisible();
});
