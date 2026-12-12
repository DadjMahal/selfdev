/**
 * Єдине джерело часу для інтерфейсу (T-137, I-06).
 *
 * Компоненти не викликають `new Date()` і `Date.now()`: вони беруть момент звідси.
 * Якщо в cookies є `mock-now` (демо-панель), береться він — інакше справжній час.
 * Година дня рахується в поясі людини (`Me.timezone`), а не в поясі браузера.
 */
export const MOCK_NOW_COOKIE = "mock-now";

/** Читає `mock-now` із рядка cookie. Повертає `null`, якщо значення немає або воно не дата. */
export function readMockNow(cookie: string): Date | null {
  const match = cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${MOCK_NOW_COOKIE}=`));
  if (!match) return null;
  const raw = decodeURIComponent(match.slice(MOCK_NOW_COOKIE.length + 1));
  const stamp = Date.parse(raw);
  return Number.isNaN(stamp) ? null : new Date(stamp);
}

/** Момент для інтерфейсу: підставлений у демо-режимі або справжній. */
export function nowWithMock(cookie: string, fallback: Date = new Date()): Date {
  return readMockNow(cookie) ?? fallback;
}

/** Година дня в поясі людини, 0–23. */
export function hourInZone(moment: Date, timeZone: string): number {
  return Number(
    new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hour12: false }).format(moment),
  );
}

/** Вечір — з 18:00 у поясі людини (вечірній варіант «Сьогодні»). */
export function isEvening(moment: Date, timeZone: string): boolean {
  return hourInZone(moment, timeZone) >= 18;
}
