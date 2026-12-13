import { expect, test } from "@playwright/test";
import { allRoutes, loadRegistry } from "./registry";

const registry = loadRegistry();

/*
 * Заголовок h1 збігається з назвою модуля, крім двох екранів, де прототип ліда ставить
 * привітання («Сьогодні») і назву місяця («Щоденник»).
 */
const HEADINGS: Record<string, RegExp> = {
  "/today": /,/,
  "/journal": /^[А-ЯІЇЄ][а-яіїє]+$/,
  "/inbox": /Усе, що ти записала/,
};

test("корінь перенаправляє на /today", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/today$/);
});

test.describe("димовий тест кожного маршруту реєстру", () => {
  for (const { route, title } of allRoutes()) {
    test(`${route} відкривається, h1 правильний, консоль чиста`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      page.on("pageerror", (error) => errors.push(String(error)));

      const response = await page.goto(route, { waitUntil: "networkidle" });
      expect(response?.status(), `статус відповіді для ${route}`).toBe(200);

      const expected = HEADINGS[route];
      if (expected) await expect(page.locator("h1")).toHaveText(expected);
      else await expect(page.locator("h1")).toHaveText(title);
      expect(errors, `помилки в консолі на ${route}`).toEqual([]);
    });
  }
});

test("невідомий шлях віддає 404 з оформленою сторінкою", async ({ page }) => {
  const response = await page.goto("/nema-takoho-modulia");
  expect(response?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveText("Сторінку не знайдено");
});

test("карта світів веде на всі модулі реєстру", async ({ page }) => {
  await page.goto("/map", { waitUntil: "networkidle" });
  const hrefs = await page.$$eval("a[href]", (links) =>
    links.map((link) => new URL(link.getAttribute("href") ?? "", link.baseURI).pathname),
  );
  for (const entry of registry.modules) {
    expect(hrefs, `посилання карти для ${entry.route}`).toContain(entry.route);
  }
});

test("палітра команд знаходить кожен модуль реєстру", async ({ page }) => {
  await page.goto("/today", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Пошук і команди" }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  for (const entry of registry.modules) {
    await page.keyboard.press("Control+a");
    await page.keyboard.type(entry.title_uk);
    await expect(
      dialog.getByRole("option", { name: new RegExp(entry.title_uk) }).first(),
      `палітра для ${entry.title_uk}`,
    ).toBeVisible();
  }
});

test("командна палітра: Ctrl+K, пошук модуля, Esc і повернення фокуса", async ({ page }) => {
  await page.goto("/today", { waitUntil: "networkidle" });

  const search = page.getByRole("button", { name: "Пошук і команди" }).first();
  await search.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(search).toBeFocused();

  await page.keyboard.press("Control+k");
  await expect(dialog).toBeVisible();
  await page.keyboard.type("Центр агентів");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/ai\/agents$/);
});

test("перемикач теми зберігає вибір між перезавантаженнями", async ({ page }) => {
  await page.goto("/today", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Тема/ }).click();
  await page.getByRole("menuitemradio", { name: "Світло" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("на 390px немає горизонтальної прокрутки й видно нижню панель", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of ["/today", "/map", "/design", "/ai/agents"]) {
    await page.goto(route, { waitUntil: "networkidle" });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `горизонтальна прокрутка на ${route}`).toBeLessThanOrEqual(1);
  }
  await expect(page.getByRole("navigation", { name: "Головна навігація" })).toBeVisible();
});

test("меню профілю показує версію поточного коду (T-140)", async ({ page, request }) => {
  // Мітка в інтерфейсі має збігатися з тим, що віддає службова перевірка.
  const health = await request.get("/health");
  expect(health.ok()).toBeTruthy();
  const info = (await health.json()) as {
    commit: string;
    branch: string;
    mode: string;
    started_at: string;
  };
  expect(info.commit, "мітка коміту в /health").toMatch(/^[0-9a-f]{7}$|^unknown$/);
  expect(info.branch.length, "гілка в /health").toBeGreaterThan(0);
  expect(["development", "production"], "режим у /health").toContain(info.mode);
  expect(typeof info.started_at, "момент старту").toBe("string");

  await page.goto("/today", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Меню профілю/ }).click();
  const version = page.getByTestId("service-version");
  await expect(version).toBeVisible();
  await expect(version).toContainText(info.commit);
  await expect(version).toContainText(info.branch);
  await expect(version).toContainText(info.mode);
});
