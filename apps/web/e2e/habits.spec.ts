import { baseUrlOf, expect, test, type Page } from "./fixtures";

/**
 * Звички (T-142): створення, відмітка минулого дня й захист від подвійного дотику.
 * Кожен тест починається зі скидання демо-даних, тому порядок запуску не важливий.
 */

const HABIT = "Ранкові записи";

test.beforeEach(async ({ context }, testInfo) => {
  await context.request.post(`${baseUrlOf(testInfo)}/mock-api/__dev/reset`);
});

/** Картка звички з демо-даних: сітка тижня, серія й смуга 30 днів живуть у ній. */
function habitCard(page: Page, title: string) {
  return page.locator("[data-testid^='habit-row-']").filter({ hasText: title });
}

/** Доступні клітинки сітки: майбутні дні вимкнені, тому остання — сьогодні. */
function openCells(page: Page, title: string) {
  return habitCard(page, title).locator("[data-testid^='habit-cell-']:not([disabled])");
}

test("створити звичку — вона з'являється у списку з ритмом словами", async ({ page }) => {
  await page.goto("/growth/habits");

  await page.getByRole("button", { name: "Додати звичку" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.locator("#habit-title").fill("Вечірня прогулянка");
  await dialog.getByRole("button", { name: "Зберегти" }).click();
  await expect(dialog).toBeHidden();

  const card = habitCard(page, "Вечірня прогулянка");
  await expect(card).toBeVisible();
  await expect(card).toContainText("щодня");
  /* Сітка нового тижня: сім клітинок, майбутні недоступні, сьогодні — можна. */
  await expect(card.locator("[data-testid^='habit-cell-']")).toHaveCount(7);
  await expect(openCells(page, "Вечірня прогулянка").last()).toBeEnabled();
});

test("відмітити минулий день — серія змінюється", async ({ page }) => {
  await page.goto("/growth/habits");
  const card = habitCard(page, HABIT);
  await expect(card).toBeVisible();

  const cells = openCells(page, HABIT);
  const total = await cells.count();
  /* Остання доступна клітинка — сьогодні, беремо перед неї. Якщо сьогодні
   * понеділок, учорашнього дня в сітці немає, тоді перевіряємо сьогоднішній. */
  const target = total > 1 ? cells.nth(total - 2) : cells.nth(total - 1);
  const streak = card.locator("[data-testid^='habit-streak-']");

  const wasChecked = (await target.getAttribute("aria-checked")) === "true";
  const streakBefore = await streak.innerText();

  const saved = page.waitForResponse(
    (response) => response.url().includes("/checkins/") && response.request().method() !== "GET",
  );
  await target.click();
  await saved;

  await expect(target).toHaveAttribute("aria-checked", wasChecked ? "false" : "true");
  await expect.poll(async () => streak.innerText()).not.toBe(streakBefore);
});

test("подвійний дотик не створює дубль", async ({ page }) => {
  await page.goto("/growth/habits");
  await expect(habitCard(page, HABIT)).toBeVisible();

  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/checkins/")) requests.push(request.method());
  });

  const cells = openCells(page, HABIT);
  const total = await cells.count();
  const target = cells.nth(total - 2);
  const wasChecked = (await target.getAttribute("aria-checked")) === "true";

  await target.dblclick();
  /* Межа захисту в компоненті — 400 мс; чекаємо, доки вікно закриється. */
  await page.waitForTimeout(600);

  expect(requests, `запити відмітки: ${requests.join(", ")}`).toHaveLength(1);
  await expect(target).toHaveAttribute("aria-checked", wasChecked ? "false" : "true");
});

test("попередній тиждень: відмітити неділю — числа змінюються", async ({ page }) => {
  await page.goto("/growth/habits");
  const card = habitCard(page, HABIT);
  await expect(card).toBeVisible();
  const streak = card.locator("[data-testid^='habit-streak-']");
  const bar = card.locator("text=Останні 30 днів");
  const beforeStreak = await streak.innerText();
  const beforeBar = await bar.innerText();

  await page.getByRole("button", { name: "Попередній тиждень" }).click();
  await expect(page).toHaveURL(/week=/);

  /* Остання доступна клітинка минулого тижня — неділя. */
  const target = openCells(page, HABIT).last();
  const wasChecked = (await target.getAttribute("aria-checked")) === "true";
  const saved = page.waitForResponse(
    (response) => response.url().includes("/checkins/") && response.request().method() !== "GET",
  );
  await target.click();
  await saved;
  await expect(target).toHaveAttribute("aria-checked", wasChecked ? "false" : "true");

  await page.getByRole("button", { name: "Наступний тиждень" }).click();
  await expect(page).not.toHaveURL(/week=/);
  await expect.poll(async () => bar.innerText()).not.toBe(beforeBar);
  await expect.poll(async () => streak.innerText()).not.toBe(beforeStreak);
});
