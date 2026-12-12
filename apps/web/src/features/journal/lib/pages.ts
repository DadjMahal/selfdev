/**
 * Склеювання сторінок стрічки (T-136, I-07): «Показати ще» додає наступну
 * сторінку за `meta.next_cursor`, не перезаписуючи вже показане.
 * Чиста функція, щоб покриття тестами не залежало від браузера.
 */
export interface Page<T> {
  data: T[];
  meta: { next_cursor: string | null; total: number };
}

export function appendPage<T extends { id: string }>(shown: T[], page: Page<T>): T[] {
  const seen = new Set(shown.map((item) => item.id));
  return [...shown, ...page.data.filter((item) => !seen.has(item.id))];
}
