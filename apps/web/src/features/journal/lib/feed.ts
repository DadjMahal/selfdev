import { addDays } from "@/lib/dates";
import type { JournalEntry } from "@/features/journal/api";

export interface EntryDay {
  date: string;
  /** Ключ підпису: «сьогодні», «вчора» або дата. */
  labelKey: "today" | "yesterday" | "date";
  entries: JournalEntry[];
}

/**
 * Групування стрічки за днями (T-113, T-132): найновіший день вище.
 * Без відомої дати «сьогодні» всі групи підписуються датою — жодних обчислень,
 * які кидають виняток, поки дата ще не прийшла (J-01).
 */
export function groupEntriesByDay(entries: JournalEntry[], today: string | null): EntryDay[] {
  const byDate = new Map<string, JournalEntry[]>();
  for (const entry of entries) {
    const list = byDate.get(entry.entry_date) ?? [];
    list.push(entry);
    byDate.set(entry.entry_date, list);
  }

  return [...byDate.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([date, list]) => ({
      date,
      labelKey:
        today === null
          ? ("date" as const)
          : date === today
            ? ("today" as const)
            : date === addDays(today, -1)
              ? ("yesterday" as const)
              : ("date" as const),
      entries: [...list].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)),
    }));
}

/** Питання для рефлексії: стабільне для дати, тексти — у словнику (i18n). */
export function reflectionQuestion(date: string, questions: readonly string[]): string {
  const seed = date.split("-").reduce((sum, part) => sum + Number(part), 0);
  return questions[seed % questions.length] ?? questions[0] ?? "";
}
