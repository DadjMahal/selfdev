import { baseUrlOf, expect, test } from "./fixtures";

/**
 * Наскрізні сценарії дня (T-124). Кожен починається зі скидання даних,
 * тому не залежить від інших і від порядку запуску.
 */



const sizes = [
  { name: "390", viewport: { width: 390, height: 844 } },
  { name: "1280", viewport: { width: 1280, height: 900 } },
];

for (const size of sizes) {
  test.describe(`сценарії дня, ${size.name} px`, () => {
    test.use({ viewport: size.viewport });

    test.beforeEach(async ({ context }, testInfo) => {
      await context.request.post(`${baseUrlOf(testInfo)}/mock-api/__dev/reset`);
    });

    test("ранок: «Сьогодні» показує намір, звички й завдання", async ({ page }) => {
      await page.goto("/today");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator("section[aria-labelledby='today-intent']")).toBeVisible();
      await expect(page.locator("section[aria-labelledby='today-habits']")).toBeVisible();
      await expect(page.locator("section[aria-labelledby='today-tasks']")).toBeVisible();
    });

    test("захоплення: нотатка потрапляє у стрічку", async ({ page }) => {
      await page.goto("/today");
      await page.getByRole("button", { name: /Швидке захоплення/ }).first().click();
      await page.getByRole("textbox").first().fill("Думка дня");
      // Людина сама каже, що це запис: підказка може лишити текст у «Вхідних» (T-323).
      await page.getByRole("dialog").getByRole("button", { name: "У щоденник" }).click();
      await page.getByRole("dialog").locator(".ms-capture").click();
      const saved = page.waitForResponse(
        (response) => response.url().includes("/inbox") && response.request().method() === "POST",
      );
      await page.keyboard.press("Control+Enter");
      await saved;
      await page.goto("/journal");
      await expect(page.getByText("Думка дня").first()).toBeVisible();
    });

    test("помилка запису не втрачає текст", async ({ page, context }, testInfo) => {
      await context.addCookies([{ name: "mock-scenario", value: "error-write", url: baseUrlOf(testInfo) }]);
      await page.goto("/journal/new");
      await page.locator("#entry-body").fill("Текст, який не має зникнути");
      await page.waitForTimeout(2500);
      await expect(page.locator("#entry-body")).toHaveValue(/не має зникнути/);
    });

    test("неділя: чернетка огляду переживає перезавантаження", async ({ page }) => {
      await page.goto("/growth/review");
      await page.locator("#review-worked").fill("Вдалося втримати ритм");
      await page.reload();
      await expect(page.locator("#review-worked")).toHaveValue(/втримати ритм/);
    });
  });
}
