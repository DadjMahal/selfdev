import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { THEMES, WIDTHS, allRoutes, slugFor } from "./registry";

const OUT = join(process.cwd(), ".screens");
const routes = allRoutes();

test.describe.configure({ mode: "serial" });

test.describe("знімки екранів для рев'ю", () => {
  for (const { route, title } of routes) {
    test(`${route} — обидві теми, 390 і 1280`, async ({ browser }) => {
      for (const theme of THEMES) {
        for (const width of WIDTHS) {
          const context = await browser.newContext({
            viewport: { width, height: 900 },
            reducedMotion: "reduce",
            colorScheme: theme === "light" ? "light" : "dark",
          });
          await context.addInitScript((value) => {
            window.localStorage.setItem("ms-theme", value);
          }, theme);

          const page = await context.newPage();
          await page.goto(route, { waitUntil: "networkidle" });
          await expect(page.locator("h1")).toHaveText(title);
          // даємо шрифтам і анімаціям стабілізуватись
          await page.evaluate(() => document.fonts.ready);
          await page.waitForTimeout(150);

          const dir = join(OUT, theme, String(width));
          mkdirSync(dir, { recursive: true });
          await page.screenshot({ path: join(dir, `${slugFor(route)}.png`), fullPage: true });
          await context.close();
        }
      }
    });
  }
});
