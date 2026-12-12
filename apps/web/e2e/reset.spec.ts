import type { APIRequestContext } from "@playwright/test";
import { baseUrlOf, expect, test } from "./fixtures";

/**
 * Скидання демо-даних із підтвердженням (T-201): скасування лишає створений
 * запис, підтвердження прибирає його. Кожен тест скидає стан на початку.
 */

const BODY = "ЗАПИС-ДЛЯ-СКИДАННЯ";

async function createEntry(request: APIRequestContext, base: string): Promise<void> {
  const response = await request.post(`${base}/mock-api/v1/journal/entries`, {
    data: { body_md: BODY, entry_date: new Date().toISOString().slice(0, 10), kind: "note" },
  });
  expect(response.status()).toBe(201);
}

async function entriesFound(request: APIRequestContext, base: string): Promise<number> {
  const response = await request.get(
    `${base}/mock-api/v1/journal/entries?q=${encodeURIComponent(BODY)}`,
  );
  const body = (await response.json()) as { meta: { total: number } };
  return body.meta.total;
}

test.beforeEach(async ({ context }, testInfo) => {
  await context.request.post(`${baseUrlOf(testInfo)}/mock-api/__dev/reset`);
});

test("скасування лишає запис, підтвердження прибирає", async ({ page, context }, testInfo) => {
  const base = baseUrlOf(testInfo);
  await createEntry(context.request, base);

  await page.goto("/today");
  await page.getByRole("button", { name: "Меню профілю" }).click();
  await page.getByRole("menuitem", { name: "Скинути демо-дані" }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/Буде видалено/)).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Лишити як є" })).toBeFocused();
  await dialog.getByRole("button", { name: "Лишити як є" }).click();
  await expect(dialog).toBeHidden();
  expect(await entriesFound(context.request, base)).toBe(1);

  /* Тепер те саме, але з підтвердженням. */
  await page.getByRole("button", { name: "Меню профілю" }).click();
  await page.getByRole("menuitem", { name: "Скинути демо-дані" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Скинути" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await expect.poll(async () => entriesFound(context.request, base)).toBe(0);
});

test("Esc закриває діалог без змін", async ({ page, context }, testInfo) => {
  const base = baseUrlOf(testInfo);
  await createEntry(context.request, base);

  await page.goto("/today");
  await page.getByRole("button", { name: "Меню профілю" }).click();
  await page.getByRole("menuitem", { name: "Скинути демо-дані" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(await entriesFound(context.request, base)).toBe(1);
});
