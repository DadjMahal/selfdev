import { readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";
import { CHANGES } from "@/i18n/changes";
import { F1_SCREENS } from "../../e2e/matrix";
import { allRoutes } from "../../e2e/registry";

/*
 * Маршрути збираємо з файлової системи (як implemented.test.ts): тест не знає
 * їх наперед. Групові теки Next і службові файли пропускаємо, динамічні
 * сегменти лишаються як [id] і збігаються з будь-яким значенням.
 */
function collectRoutes(dir: string, prefix: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isFile() && entry.name === "page.tsx") {
      out.push(prefix === "" ? "/" : prefix);
      continue;
    }
    if (entry.isDirectory()) {
      out.push(...collectRoutes(join(dir, entry.name), `${prefix}/${entry.name}`));
    }
  }
  return out;
}

function matchesPattern(href: string, pattern: string): boolean {
  const hrefParts = href.split("/").filter(Boolean);
  const patternParts = pattern.split("/").filter(Boolean);
  if (hrefParts.length !== patternParts.length) return false;
  return hrefParts.every(
    (segment, index) => patternParts[index]?.startsWith("[") || patternParts[index] === segment,
  );
}

describe("сторінка «Що нового» (T-141)", () => {
  const routes = collectRoutes(join(process.cwd(), "src", "app", "(app)"), "");

  it("адреса кожного запису існує серед маршрутів застосунку", () => {
    for (const entry of CHANGES) {
      const found = routes.some((pattern) => matchesPattern(entry.href, pattern));
      expect(found, `${entry.task}: ${entry.href} поза маршрутами: ${routes.join(", ")}`).toBe(true);
    }
  });

  it("записи йдуть від найновіших, у кожного 1–3 кроки «Спробуй»", () => {
    const dates = CHANGES.map((entry) => entry.date);
    for (let index = 1; index < dates.length; index += 1) {
      const previous = dates[index - 1] ?? "";
      const current = dates[index] ?? "";
      expect(previous >= current, `порядок дат: ${previous} перед ${current}`).toBe(true);
    }
    for (const entry of CHANGES) {
      expect(entry.date, entry.title).toMatch(/^2026-12-\d{2}$/);
      expect(entry.task, entry.title).toMatch(/^T-\d+$/);
      expect(entry.href, entry.title).toMatch(/^\//);
      expect(entry.steps.length, entry.title).toBeGreaterThanOrEqual(1);
      expect(entry.steps.length, entry.title).toBeLessThanOrEqual(3);
    }
  });

  it("адреса кожного запису є в матриці знімків або серед службових сторінок", () => {
    const matrix = new Set(F1_SCREENS.map((screen) => screen.route));
    for (const entry of CHANGES) {
      /* Екран із динамічним сегментом (/growth/goals/[id]) у матриці немає:
       * там лише списки, тому перевіряємо префікс. */
      const covered =
        matrix.has(entry.href) ||
        [...matrix].some((route) => entry.href.startsWith(route + "/")) ||
        entry.href === "/changes" ||
        entry.href === "/service/crash";
      expect(covered, `${entry.task}: ${entry.href} немає в матриці знімків`).toBe(true);
    }
  });

  it("/changes є в димовому тесті з правильною назвою", () => {
    const route = allRoutes().find((item) => item.route === "/changes");
    expect(route, "немає /changes у allRoutes").toBeTruthy();
    expect(route?.title).toBe("Що нового");
  });
});
