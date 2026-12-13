import { baseUrlOf, expect, test } from "./fixtures";

/**
 * «Вхідні» і швидке захоплення (T-323, T-324): людина пише як думається,
 * застосунок підказує, чим це може стати, і зберігає в потрібне місце.
 */

test.beforeEach(async ({ context }, testInfo) => {
  await context.addCookies([
    { name: "mock-now", value: "2026-12-12T09:00:00Z", url: baseUrlOf(testInfo) },
  ]);
  await context.request.post(`${baseUrlOf(testInfo)}/mock-api/__dev/reset`);
});

test("захоплення з датою стає справою", async ({ page }) => {
  await page.goto("/today", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Швидке захоплення" }).first().click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const field = dialog.locator(".ms-capture");
  await field.fill("Нагадай завтра о 10 подзвонити Олені");

  await expect(dialog.getByRole("button", { name: "Справа" })).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.locator(".ms-hint")).toContainText("завтра, 10:00");

  await page.keyboard.press("Control+Enter");
  await expect(dialog.locator(".ms-dialog-foot")).toContainText("Збережено як справу");

  await page.goto("/growth/tasks", { waitUntil: "networkidle" });
  await expect(page.getByText("подзвонити Олені", { exact: false }).first()).toBeVisible();
});

test("захоплення про стан стає записом щоденника", async ({ page }) => {
  await page.goto("/today", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Швидке захоплення" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.locator(".ms-capture").fill("Вдячна за розмову з мамою");
  await expect(dialog.getByRole("button", { name: "У щоденник" })).toHaveAttribute("aria-pressed", "true");
  await dialog.getByRole("button", { name: "Зберегти" }).click();
  await expect(dialog.locator(".ms-dialog-foot")).toContainText("Збережено в щоденник");

  await page.goto("/journal", { waitUntil: "networkidle" });
  await expect(page.getByText("Вдячна за розмову з мамою").first()).toBeVisible();
});

test("«Вхідні»: дія створює справу, скасування повертає запис", async ({ page }) => {
  await page.goto("/inbox", { waitUntil: "networkidle" });
  const items = page.locator("[data-inbox-item]");
  await expect(items.first()).toBeVisible();

  const first = items.first();
  const text = (await first.locator(".ms-said").first().textContent()) ?? "";
  await first.getByRole("button", { name: /У справи|У щоденник|В ідеї/ }).first().click();

  await expect(page.getByText("Скасувати дію").first()).toBeVisible();
  await page.getByRole("button", { name: "Скасувати дію" }).first().click();
  await expect(page.locator("[data-inbox-item]").filter({ hasText: text }).first()).toBeVisible();
});

test("«Вхідні»: порожній стан і підключення", async ({ page, context }, testInfo) => {
  await context.addCookies([
    { name: "mock-scenario", value: "empty", url: baseUrlOf(testInfo) },
  ]);
  await page.goto("/inbox", { waitUntil: "networkidle" });
  await expect(page.locator(".ms-empty")).toBeVisible();
  await expect(page.getByText("Усе розібрано").first()).toBeVisible();
});
