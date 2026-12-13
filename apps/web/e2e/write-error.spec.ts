import { baseUrlOf, expect, test } from "./fixtures";

/**
 * Помилка запису на сторінках-деталях (T-205): редактор запису зберігає текст
 * і пропонує «Повторити», а відмітка кроку цілі повертається назад.
 */

test.beforeEach(async ({ context }, testInfo) => {
  const base = baseUrlOf(testInfo);
  await context.request.post(`${base}/mock-api/__dev/reset`);
  await context.addCookies([{ name: "mock-scenario", value: "error-write", url: base }]);
});

test("/journal/[id]: текст лишається, є «Не збережено» і «Повторити»", async ({ page, context }, testInfo) => {
  const base = baseUrlOf(testInfo);
  const list = await context.request.get(`${base}/mock-api/v1/journal/entries?limit=1`);
  const body = (await list.json()) as { data: { id: string }[] };
  const id = body.data[0]?.id ?? "";

  await page.goto(`/journal/${id}`);
  const editor = page.locator("#entry-body");
  await expect(editor).toBeVisible();
  await editor.fill("Текст, який має лишитися при помилці запису");

  await expect(page.getByText("Не збережено")).toBeVisible();
  await expect(page.getByRole("button", { name: "Спробувати ще раз" })).toBeVisible();
  await expect(editor).toHaveValue(/має лишитися/);
});

test("/growth/goals/[id]: відмітка кроку повертається назад із повідомленням", async ({ page, context }, testInfo) => {
  const base = baseUrlOf(testInfo);
  const list = await context.request.get(`${base}/mock-api/v1/growth/goals?status=active&limit=1`);
  const body = (await list.json()) as { data: { id: string; milestones: { title: string; done: boolean }[] }[] };
  const goal = body.data[0];
  expect(goal, "у демо-даних немає активної цілі").toBeTruthy();
  const step = goal?.milestones.find((milestone) => !milestone.done) ?? goal?.milestones[0];
  expect(step, "у цілі немає кроків").toBeTruthy();

  await page.goto(`/growth/goals/${goal?.id ?? ""}`);
  const check = page.getByRole("checkbox", { name: step?.title ?? "" });
  await expect(check).toBeVisible();
  const before = await check.isChecked();

  await check.click();
  await expect(page.getByText("Щось пішло не так")).toBeVisible();
  if (before) await expect(check).toBeChecked();
  else await expect(check).not.toBeChecked();
});
