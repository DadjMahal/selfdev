/*
 * Чисті допоміжники екрана завдань (T-144): підпис терміну, номер пріоритету
 * і порції у згорнутій групі «Виконано». Уся математика на рядках ISO —
 * тому тести не залежать від часового поясу машини.
 */
import { addDays } from "@/lib/dates";

export type DueTarget = "today" | "tomorrow" | "none" | "date";

export interface DueLabels {
  today: string;
  tomorrow: string;
  none: string;
}

/*
 * «сьогодні», «завтра», інакше — дата без року. Минулий термін не стає
 * червоним: це факт, а не провина.
 */
export function dueLabel(
  due: string | null | undefined,
  today: string,
  words: DueLabels,
  format: (iso: string) => string,
): string {
  if (!due) return words.none;
  if (due === today) return words.today;
  if (due === addDays(today, 1)) return words.tomorrow;
  return format(due);
}

/* Пріоритет 1–4; усе інше вважаємо третім, як і мок-API. */
export function priorityOf(priority: number | null | undefined): 1 | 2 | 3 | 4 {
  if (priority === 1 || priority === 2 || priority === 3 || priority === 4) return priority;
  return 3;
}

export const DONE_PAGE = 20;

/* Останні 20 виконаних, «Показати ще» додає ще одну порцію. */
export function doneSlice<T>(done: readonly T[], shown: number): T[] {
  return done.slice(0, Math.max(0, shown));
}

export function hasMoreDone<T>(done: readonly T[], shown: number): boolean {
  return done.length > shown;
}
