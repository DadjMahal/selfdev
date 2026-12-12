/**
 * Робота з датами без залежностей. Усі функції чисті: приймають дату рядком
 * або `Date`, не читають системний час (крім `todayInZone`, якій час передають).
 *
 * День у застосунку визначається в часовому поясі людини (`Me.timezone`), а не
 * в поясі сервера чи браузера. Саме тому тут немає `getDay()` без поясу.
 */

const DAY_MS = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Перевірка формату `YYYY-MM-DD` (T-136). Функції нижче не приймають інших рядків:
 * інакше `Date.parse` тихо повертає `NaN`, а далі з'являється `RangeError` у рендері.
 */
export function assertIsoDate(value: string, fn: string): string {
  if (!ISO_DATE.test(value)) {
    throw new Error(`${fn}: expected YYYY-MM-DD, got "${value}"`);
  }
  return value;
}

/** Дата `YYYY-MM-DD` у заданому часовому поясі. */
export function todayInZone(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Додає (або віднімає) дні до дати `YYYY-MM-DD`. */
export function addDays(dateIso: string, days: number): string {
  assertIsoDate(dateIso, "addDays");
  const stamp = Date.parse(`${dateIso}T00:00:00Z`);
  return new Date(stamp + days * DAY_MS).toISOString().slice(0, 10);
}

/** Різниця в днях: `to - from`. */
export function daysBetween(from: string, to: string): number {
  assertIsoDate(from, "daysBetween");
  assertIsoDate(to, "daysBetween");
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/** День тижня: 1 — понеділок, 7 — неділя. */
export function weekday(dateIso: string): number {
  assertIsoDate(dateIso, "weekday");
  const day = new Date(`${dateIso}T00:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

/** Понеділок тижня, у якому лежить дата. */
export function startOfWeek(dateIso: string): string {
  return addDays(dateIso, -(weekday(dateIso) - 1));
}

/** Неділя тижня, у якому лежить дата. */
export function endOfWeek(dateIso: string): string {
  return addDays(startOfWeek(dateIso), 6);
}

/** Чи лежить дата в межах періоду включно. */
export function isWithin(dateIso: string, from: string, to: string): boolean {
  assertIsoDate(dateIso, "isWithin");
  assertIsoDate(from, "isWithin");
  assertIsoDate(to, "isWithin");
  return dateIso >= from && dateIso <= to;
}

/** Перший день місяця, у якому лежить дата. */
export function startOfMonth(dateIso: string): string {
  return `${dateIso.slice(0, 7)}-01`;
}

/** Останній день місяця, у якому лежить дата. */
export function endOfMonth(dateIso: string): string {
  assertIsoDate(dateIso, "endOfMonth");
  const [year, month] = dateIso.split("-").map(Number);
  const nextMonth = month === 12 ? { year: (year ?? 0) + 1, month: 1 } : { year: year ?? 0, month: (month ?? 0) + 1 };
  return addDays(`${nextMonth.year}-${String(nextMonth.month).padStart(2, "0")}-01`, -1);
}

/** «7 грудня» — без року, для підписів у межах року. */
export function formatDayMonth(dateIso: string): string {
  return new Intl.DateTimeFormat("uk-UA", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${dateIso}T00:00:00Z`));
}

/** «7 – 13 грудня» або «28 грудня – 3 січня». */
export function formatRange(from: string, to: string): string {
  const start = formatDayMonth(from);
  const end = formatDayMonth(to);
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  if (sameMonth) {
    const startDay = start.split(" ")[0] ?? start;
    return `${startDay} – ${end}`;
  }
  return `${start} – ${end}`;
}

/**
 * Комірки місяця для смуги днів (T-136): `null` — порожня клітинка до першого числа.
 * Кількість днів береться з `endOfMonth`, зсув — з дня тижня першого числа.
 */
export function monthCells(month: string): (string | null)[] {
  assertIsoDate(`${month}-01`, "monthCells");
  const first = `${month}-01`;
  const days = Number(endOfMonth(first).slice(8, 10));
  const offset = weekday(first) - 1;
  return [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: days }, (_, index) => addDays(first, index)),
  ];
}
