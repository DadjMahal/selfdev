/**
 * Єдине джерело часу для мок-API.
 *
 * Правило: у `src/mocks/` немає `new Date()` і `Date.now()` поза цим файлом —
 * це перевіряє `scripts/lint-mocks-time.mjs`. Так «сьогодні» завжди
 * обчислюється на кожен запит, а тести й знімки можуть керувати часом.
 */
import { todayInZone } from "@/lib/dates";

/** Поточний час. Єдиний виклик `new Date()` у моках. */
export function clockNow(): Date {
  return new Date();
}

/** ISO-позначка часу для `created_at` / `updated_at`. */
export function nowIso(at: Date = clockNow()): string {
  return at.toISOString();
}

/** «Сьогодні» в часовому поясі людини. */
export function todayFor(timeZone: string, at: Date = clockNow()): string {
  return todayInZone(at, timeZone);
}

/**
 * Керований час для тестів і знімків: заголовок `x-mock-now` або cookie `mock-now`
 * з ISO-датою, наприклад `2026-12-07T22:30:00Z`. Некоректне значення ігнорується.
 */
export function parseMockNow(...values: (string | null | undefined)[]): Date | null {
  for (const value of values) {
    if (!value) continue;
    const stamp = Date.parse(value);
    if (!Number.isNaN(stamp)) return new Date(stamp);
  }
  return null;
}
