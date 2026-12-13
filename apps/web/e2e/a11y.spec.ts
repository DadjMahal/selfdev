import AxeBuilder from "@axe-core/playwright";

import { expect, test } from "./fixtures";

/** Усі екрани спринту: axe перевіряє кожен (T-123). */
const pages = [
  { route: "/design", title: "Дизайн-система" },
  { route: "/map", title: "Карта світів" },
  /* Заголовок «Сьогодні» — привітання, «Щоденника» — назва місяця (прототип ліда). */
  { route: "/today", title: /,/ },
  { route: "/inbox", title: /Усе, що ти записала/ },
  { route: "/journal", title: /[А-ЯІЇЄ][а-яіїє]+/ },
  { route: "/journal/summary", title: /Підсумки/ },
  { route: "/growth", title: /Розвиток/ },
  { route: "/growth/habits", title: /Звички/ },
  { route: "/growth/tasks", title: /Завдання/ },
  { route: "/growth/review", title: /Тижневий огляд/ },
];

for (const { route, title } of pages) {
  test(`axe: ${route} без порушень serious і critical`, async ({ page }) => {
    await page.goto(route, { waitUntil: "networkidle" });
    const heading = page.locator("h1").first();
    if (typeof title === "string") await expect(heading).toHaveText(title);
    else await expect(heading).toHaveText(title);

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
