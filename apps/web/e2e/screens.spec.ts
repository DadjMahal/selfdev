import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { THEMES, allRoutes, slugFor } from "./registry";

/**
 * Знімки для рев'ю (T-105).
 *
 * Метод (R-05): на телефоні закріплена нижня навігація під час `fullPage` малюється
 * посеред сторінки. Тому для 390 px робимо два файли:
 *   `<slug>.png`      — видима область 390×844, навігація на своєму місці;
 *   `<slug>.full.png` — уся сторінка, закріплені елементи приховані на час зйомки.
 *
 * Структура: `.screens/<тема>/<ширина>/<slug>[.<стан>][.full].png`.
 */

const OUT = join(process.cwd(), ".screens");
const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 900 };

/** Екрани F1 світу «Я»: з'являються в міру виконання частини B. */
const F1_SCREENS: { route: string; slug: string; title: RegExp }[] = [
  { route: "/today", slug: "today", title: /Сьогодні/ },
  { route: "/journal", slug: "journal", title: /Щоденник/ },
  { route: "/journal/new", slug: "journal-new", title: /Новий запис/ },
  { route: "/journal/summary", slug: "journal-summary", title: /Підсумки/ },
  { route: "/growth", slug: "growth", title: /Розвиток/ },
  { route: "/growth/habits", slug: "growth-habits", title: /Звички/ },
  { route: "/growth/tasks", slug: "growth-tasks", title: /Завдання/ },
  { route: "/growth/review", slug: "growth-review", title: /Тижневий огляд/ },
];

/**
 * Екрани, яких ще немає: не відвідуються, але й не пропускаються мовчки —
 * їх друкує підсумок, і вони лежать у `counts.json` як `pending` (T-129).
 * До T-126 цей перелік порожній.
 */
const PENDING: { route: string; task: string }[] = [
  { route: "/journal/new", task: "T-114" },
  { route: "/journal/summary", task: "T-115" },
  { route: "/growth", task: "T-116" },
  { route: "/growth/habits", task: "T-118" },
  { route: "/growth/tasks", task: "T-119" },
  { route: "/growth/review", task: "T-120" },
];

const PENDING_ROUTES = new Set(PENDING.map((item) => item.route));

/** Стани для екранів зі списками (група B). */
const STATE_SCREENS: { route: string; slug: string; state: "empty" | "error" }[] = [
  { route: "/today", slug: "today", state: "empty" },
  { route: "/journal", slug: "journal", state: "empty" },
  { route: "/journal", slug: "journal", state: "error" },
  { route: "/growth", slug: "growth", state: "empty" },
  { route: "/growth/habits", slug: "growth-habits", state: "empty" },
  { route: "/growth/tasks", slug: "growth-tasks", state: "error" },
];

const counts: Record<string, number> = {};
function count(group: string, amount: number): void {
  counts[group] = (counts[group] ?? 0) + amount;
}

test.describe.configure({ mode: "serial" });

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

async function openPage(
  browser: Browser,
  route: string,
  theme: string,
  viewport: { width: number; height: number },
  scenario?: string,
): Promise<Page> {
  const context = await browser.newContext({
    viewport,
    reducedMotion: "reduce",
    colorScheme: theme === "light" ? "light" : "dark",
  });
  await context.addInitScript((value) => {
    window.localStorage.setItem("ms-theme", value);
    if (value === "shadow" || value === "light") {
      document.documentElement.dataset.theme = value;
    }
  }, theme);
  if (scenario) {
    await context.addCookies([{ name: "mock-scenario", value: scenario, url: baseURL }]);
  }
  const page = await context.newPage();
  const response = await page.goto(route, { waitUntil: "networkidle" });
  const status = response?.status() ?? 0;
  if (status === 0 || status >= 400) {
    await context.close();
    throw new Error(`${route} віддав ${status}: сторінки немає, а її не внесено в PENDING`);
  }
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  return page;
}

async function shoot(page: Page, theme: string, width: number, name: string): Promise<void> {
  const dir = join(OUT, theme, String(width));
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${name}.png`) });
}

/** Ховає закріплені панелі, щоб повний знімок не мав навігації посеред вмісту. */
async function hideFixed(page: Page): Promise<void> {
  await page.addStyleTag({
    content: "header, nav, aside, [role='dialog'], [data-radix-popper-content-wrapper] { position: static !important; }",
  });
  await page.waitForTimeout(80);
}

test.describe("група C: заглушки, карта й службові сторінки", () => {
  const f1Routes = new Set(F1_SCREENS.map((screen) => screen.route));
  for (const { route, title } of allRoutes()) {
    if (f1Routes.has(route)) continue;
    test(`${route} — 1280 обидві теми, 390 «Тінь»`, async ({ browser }) => {
      for (const theme of THEMES) {
        const page = await openPage(browser, route, theme, DESKTOP);
        await expect(page.locator("h1")).toContainText(title);
        await shoot(page, theme, DESKTOP.width, slugFor(route));
        count("C", 1);
        await page.context().close();
      }

      const phone = await openPage(browser, route, "shadow", PHONE);
      await shoot(phone, "shadow", PHONE.width, slugFor(route));
      await hideFixed(phone);
      await phone.screenshot({ path: join(OUT, "shadow", String(PHONE.width), `${slugFor(route)}.full.png`), fullPage: true });
      count("C", 2);
      await phone.context().close();
    });
  }

  test("/design/data — обидві теми на 1280", async ({ browser }) => {
    for (const theme of THEMES) {
      const page = await openPage(browser, "/design/data", theme, DESKTOP);
      await shoot(page, theme, DESKTOP.width, "design-data");
      count("C", 1);
      await page.context().close();
    }
  });
});

test.describe("група A: екрани світу «Я»", () => {
  for (const screen of F1_SCREENS) {
    if (PENDING_ROUTES.has(screen.route)) continue;
    test(`${screen.route} — 1280 і 390, обидві теми`, async ({ browser }) => {
      for (const theme of THEMES) {
        const desktop = await openPage(browser, screen.route, theme, DESKTOP);
        if (!desktop) continue;
        await expect(desktop.locator("h1")).toContainText(screen.title);
        await shoot(desktop, theme, DESKTOP.width, screen.slug);
        count("A", 1);
        await desktop.context().close();

        const phone = await openPage(browser, screen.route, theme, PHONE);
        if (!phone) continue;
        await shoot(phone, theme, PHONE.width, screen.slug);
        await hideFixed(phone);
        await phone.screenshot({
          path: join(OUT, theme, String(PHONE.width), `${screen.slug}.full.png`),
          fullPage: true,
        });
        count("A", 2);
        await phone.context().close();
      }
    });
  }

  test("today увечері — керований час", async ({ browser }) => {
    const context = await browser.newContext({ viewport: PHONE, reducedMotion: "reduce", colorScheme: "dark" });
    await context.addCookies([
      { name: "mock-now", value: "2026-12-07T17:30:00Z", url: baseURL },
    ]);
    const page = await context.newPage();
    const response = await page.goto("/today", { waitUntil: "networkidle" });
    expect(response?.status(), "вечірній /today" ).toBeLessThan(400);
    await page.evaluate(() => document.fonts.ready);
    await shoot(page, "shadow", PHONE.width, "today.evening");
    count("A", 1);
    await context.close();
  });
});

test.describe("група B: стани екранів зі списками", () => {
  for (const screen of STATE_SCREENS) {
    test(`${screen.route} — стан ${screen.state}`, async ({ browser }) => {
      const page = await openPage(browser, screen.route, "shadow", PHONE, screen.state);
      await shoot(page, "shadow", PHONE.width, `${screen.slug}.${screen.state}`);
      count("B", 1);
      await page.context().close();
    });
  }
});

test.describe("група D: накладки", () => {
  const overlays: { name: string; open: (page: Page) => Promise<void> }[] = [
    {
      name: "palette",
      open: async (page) => {
        await page.keyboard.press("Control+k");
        await expect(page.getByRole("dialog")).toBeVisible();
      },
    },
    {
      name: "capture",
      open: async (page) => {
        await page.getByRole("button", { name: /Швидке захоплення/ }).first().click();
        await expect(page.getByRole("dialog")).toBeVisible();
      },
    },
  ];

  for (const overlay of overlays) {
    test(`${overlay.name} — «Тінь» 390 і «Світло» 1280`, async ({ browser }) => {
      for (const theme of ["shadow", "light"]) {
        const viewport = theme === "shadow" ? PHONE : DESKTOP;
        const page = await openPage(browser, "/today", theme, viewport);
        await overlay.open(page);
        await shoot(page, theme, viewport.width, `overlay-${overlay.name}`);
        count("D", 1);
        await page.context().close();
      }
    });
  }
});

test.afterAll(() => {
  mkdirSync(OUT, { recursive: true });
  const payload = { ...counts, pending: PENDING.length };
  writeFileSync(join(OUT, "counts.json"), JSON.stringify(payload, null, 2));
  const summary = Object.entries(counts)
    .map(([group, amount]) => `${group}: ${amount}`)
    .join(", ");
  const waiting = PENDING.map((item) => `${item.route} (${item.task})`).join(", ");
  console.log(`Знімки за групами — ${summary}`);
  console.log(waiting ? `Очікують: ${waiting}` : "Очікують: нічого");
});
