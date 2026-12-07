import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = [
  { route: "/design", title: "Дизайн-система" },
  { route: "/map", title: "Карта світів" },
  { route: "/today", title: "Сьогодні" },
];

for (const { route, title } of pages) {
  test(`axe: ${route} без порушень serious і critical`, async ({ page }) => {
    await page.goto(route, { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toHaveText(title);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    const blocking = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );

    expect(
      blocking.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.slice(0, 3).map((node) => node.target.join(" ")),
      })),
      `порушення доступності на ${route}`,
    ).toEqual([]);
  });
}
