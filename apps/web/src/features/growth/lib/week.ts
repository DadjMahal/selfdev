/*
 * Чисті допоміжники тижневої сітки звичок (T-142).
 * Дати — рядки ISO YYYY-MM-DD, тиждень пн–нд. Уся математика на рядках,
 * тому сітка не залежить від часового поясу машини: «сьогодні» приходить
 * з Me.timezone (lib/dates.todayInZone), а не з системного часу браузера.
 */
import { addDays, startOfWeek, todayInZone } from "@/lib/dates";

export interface WeekCell {
  date: string;
  /* 1 — понеділок … 7 — неділя. */
  weekday: number;
  /* Після «сьогодні»: відмітити не можна. */
  isFuture: boolean;
}

/* Сім клітинок поточного тижня, пн–нд. */
export function weekCells(today: string): WeekCell[] {
  const start = startOfWeek(today);
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(start, index);
    return { date, weekday: index + 1, isFuture: date > today };
  });
}

/* Відмітити можна минулий або поточний день; майбутній — ні. */
export function canCheck(date: string, today: string): boolean {
  return date <= today;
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
