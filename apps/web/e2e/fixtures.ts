import { test as base, expect, type Page } from "@playwright/test";

export interface PageHealth {
  /** Винятки, які сторінка кинула під час виконання. */
  errors: string[];
}

/**
 * Фікстура здоров'я сторінки (T-135): збирає `pageerror` і перевіряє, що
 * замість екрана не показано межу помилок.
 * Тести самої межі вимикають перевірку параметром `allowErrorBoundary: true`.
 */
/**
 * Адреса сервера для cookie сценаріїв (T-138, I-03): береться з конфігурації
 * Playwright, а не з літерала в тесті.
 */
export function baseUrlOf(info: { project: { use: { baseURL?: string } } }): string {
  const url = info.project.use.baseURL;
  if (!url) throw new Error("Playwright baseURL is not configured");
  return url;
}

export const test = base.extend<{ pageHealth: PageHealth; allowErrorBoundary: boolean }>({
  allowErrorBoundary: [false, { option: true }],

  pageHealth: async ({ page }, useHealth) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await useHealth({ errors });
  },

  page: async ({ page, allowErrorBoundary }, usePage) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await usePage(page);
    if (allowErrorBoundary) return;
    expect(errors, `винятки сторінки: ${errors.join(" | ")}`).toEqual([]);
    const boundary = await page.locator("[data-error-boundary]").count();
    expect(boundary, "на сторінці показано межу помилок").toBe(0);
  },
});

export { expect };
export type { Page };
