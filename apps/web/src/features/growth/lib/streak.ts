/**
 * Чиста логіка серії звички. Жодних залежностей від React, БД чи API.
 * Дати — рядки ISO `YYYY-MM-DD`, тиждень починається з понеділка.
 */

export type Cadence = "daily" | "weekly";

export interface StreakInput {
  /** Відмітки у форматі YYYY-MM-DD, у будь-якому порядку. */
  checkins: readonly string[];
  /** «Сьогодні» — щоб результат був передбачуваним у тестах. */
  today: string;
  cadence: Cadence;
  /** Скільки відміток потрібно за період: 1 для щоденної, 1–7 для тижневої. */
  timesPerPeriod?: number;
}

export interface StreakResult {
  current: number;
  best: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function toDayNumber(isoDate: string): number {
  const [year, month, day] = isoDate.split("-").map(Number);
  return Math.floor(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1) / DAY_MS);
}

export function fromDayNumber(value: number): string {
  return new Date(value * DAY_MS).toISOString().slice(0, 10);
}

export function addDays(isoDate: string, days: number): string {
  return fromDayNumber(toDayNumber(isoDate) + days);
}

/** Понеділок тижня, у якому лежить дата. */
export function weekStart(isoDate: string): string {
  const dayNumber = toDayNumber(isoDate);
  const weekday = new Date(dayNumber * DAY_MS).getUTCDay(); // 0 — неділя
  const offset = (weekday + 6) % 7;
  return fromDayNumber(dayNumber - offset);
}

function uniqueSorted(checkins: readonly string[]): number[] {
  return [...new Set(checkins)]
    .filter((value) => /^\d{4}-\d{2}-\d{2}$/.test(value))
    .map(toDayNumber)
    .sort((a, b) => a - b);
}

function dailyStreak(days: number[], todayNumber: number): StreakResult {
  const present = new Set(days);

  let cursor = todayNumber;
  if (!present.has(cursor)) cursor -= 1; // сьогодні ще не відмічено — серія не втрачена
  let current = 0;
  while (present.has(cursor)) {
    current += 1;
    cursor -= 1;
  }

  let best = 0;
  let run = 0;
  let previous: number | undefined;
  for (const day of days) {
    run = previous !== undefined && day === previous + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }

  return { current, best: Math.max(best, current) };
}

function weeklyStreak(
  days: number[],
  todayNumber: number,
  timesPerPeriod: number,
): StreakResult {
  const required = Math.max(1, Math.min(timesPerPeriod, 7));
  const counts = new Map<number, number>();
  for (const day of days) {
    const start = toDayNumber(weekStart(fromDayNumber(day)));
    counts.set(start, (counts.get(start) ?? 0) + 1);
  }

  const isComplete = (weekStartNumber: number) => (counts.get(weekStartNumber) ?? 0) >= required;

  const currentWeek = toDayNumber(weekStart(fromDayNumber(todayNumber)));
  let cursor = isComplete(currentWeek) ? currentWeek : currentWeek - 7;
  let current = 0;
  while (isComplete(cursor)) {
    current += 1;
    cursor -= 7;
  }

  let best = 0;
  let run = 0;
  let previousWeek: number | undefined;
  const completeWeeks = [...counts.keys()].filter(isComplete).sort((a, b) => a - b);
  for (const week of completeWeeks) {
    run = previousWeek !== undefined && week === previousWeek + 7 ? run + 1 : 1;
    best = Math.max(best, run);
    previousWeek = week;
  }

  return { current, best: Math.max(best, current) };
}

export function computeStreak({
  checkins,
  today,
  cadence,
  timesPerPeriod = 1,
}: StreakInput): StreakResult {
  const days = uniqueSorted(checkins);
  const todayNumber = toDayNumber(today);
  if (cadence === "weekly") return weeklyStreak(days, todayNumber, timesPerPeriod);
  return dailyStreak(days, todayNumber);
}

/** Відмітки за останні `days` днів (включно з сьогодні), відсортовані за зростанням. */
export function recentCheckins(
  checkins: readonly string[],
  today: string,
  days = 30,
): string[] {
  const from = toDayNumber(today) - (days - 1);
  return [...new Set(checkins)]
    .filter((value) => {
      const number = toDayNumber(value);
      return number >= from && number <= toDayNumber(today);
    })
    .sort();
}

/** Чи відмічено сьогодні. */
export function isCheckedToday(checkins: readonly string[], today: string): boolean {
  return checkins.includes(today);
}
