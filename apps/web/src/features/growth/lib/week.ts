/*
 * Чисті допоміжники тижневої сітки звичок (T-142, T-202).
 * Дати — рядки ISO YYYY-MM-DD, тиждень пн–нд. Уся математика на рядках,
 * тому сітка не залежить від часового поясу машини: «сьогодні» приходить
 * з Me.timezone (lib/dates.todayInZone), а не з системного часу браузера.
 */
import { addDays, startOfWeek, todayInZone } from "@/lib/dates";

/** Скільки минулих тижнів можна гортати: дані є лише за останні 30 днів. */
export const MAX_PAST_WEEKS = 4;

/** Вікно відміток: сьогодні й 29 днів до нього включно. */
export const CHECKIN_WINDOW_DAYS = 30;

export interface WeekCell {
  date: string;
  /* 1 — понеділок … 7 — неділя. */
  weekday: number;
  /* Після «сьогодні»: відмітити не можна. */
  isFuture: boolean;
  /* Старше за вікно 30 днів: даних про такий день уже немає. */
  isTooOld: boolean;
}

/* Сім клітинок тижня, що починається з `weekStartDate` (понеділок). */
export function weekCells(weekStartDate: string, today: string): WeekCell[] {
  const oldest = addDays(today, -(CHECKIN_WINDOW_DAYS - 1));
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(weekStartDate, index);
    return { date, weekday: index + 1, isFuture: date > today, isTooOld: date < oldest };
  });
}

/* Відмітити можна минулий або поточний день у межах 30 днів. */
export function canCheck(date: string, today: string): boolean {
  const oldest = addDays(today, -(CHECKIN_WINDOW_DAYS - 1));
  return date <= today && date >= oldest;
}

/* Понеділок тижня, у якому лежить дата. */
export function currentWeekStart(today: string): string {
  return startOfWeek(today);
}

export function shiftWeek(monday: string, delta: number): string {
  return addDays(monday, 7 * delta);
}

/**
 * Тиждень з адреси (`?week=2026-12-01`). Приймаємо лише понеділок у межах
 * чотирьох минулих тижнів і поточного; усе інше — поточний тиждень.
 */
export function weekParamStart(value: string | null | undefined, today: string): string {
  const current = startOfWeek(today);
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return current;
  if (startOfWeek(value) !== value) return current;
  if (value > current) return current;
  if (value < shiftWeek(current, -MAX_PAST_WEEKS)) return current;
  return value;
}

/* Скільки тижнів від поточного (0 — цей тиждень, 1 — минулий). */
export function weeksAgo(monday: string, today: string): number {
  const current = startOfWeek(today);
  const diff = Math.round((Date.parse(`${current}T00:00:00Z`) - Date.parse(`${monday}T00:00:00Z`)) / (7 * 86_400_000));
  return Number.isFinite(diff) ? diff : 0;
}

export interface RhythmWords {
  daily: string;
  perWeek: string;
  /* Форми множини: «раз», «рази», «разів». */
  times: readonly [string, string, string];
}

/* «щодня», «1 раз на тиждень», «3 рази на тиждень» — без заміни плейсхолдерів. */
export function rhythmLabel(
  cadence: "daily" | "weekly",
  timesPerPeriod: number,
  words: RhythmWords,
): string {
  if (cadence === "daily") return words.daily;
  const count = Math.max(1, Math.min(timesPerPeriod, 7));
  const category = new Intl.PluralRules("uk-UA").select(count);
  const form = category === "one" ? words.times[0] : category === "few" ? words.times[1] : words.times[2];
  return `${count} ${form} ${words.perWeek}`;
}

/*
 * День для сітки: той самий, що віддає /today, — обчислений у поясі людини.
 * Окрема функція, щоб сітка й сервер не могли розійтися опівнічі.
 */
export function gridToday(now: Date, timeZone: string): string {
  return todayInZone(now, timeZone);
}
