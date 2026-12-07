/** Форматування дат, чисел і множини через Intl із локаллю uk-UA. */

export const LOCALE = "uk-UA";
export const TIME_ZONE = "Europe/Kyiv";

const longDate = new Intl.DateTimeFormat(LOCALE, {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: TIME_ZONE,
});

const shortDate = new Intl.DateTimeFormat(LOCALE, {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const dayMonth = new Intl.DateTimeFormat(LOCALE, {
  day: "numeric",
  month: "long",
  timeZone: TIME_ZONE,
});

const decimal = new Intl.NumberFormat(LOCALE);
const plurals = new Intl.PluralRules(LOCALE);

function toDate(iso: string): Date {
  // Дата без часу трактується як північ за Києвом, щоб день не зсувався.
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00+02:00`) : new Date(iso);
}

/** «понеділок, 7 грудня» */
export function formatDateLong(iso: string): string {
  return longDate.format(toDate(iso));
}

/** «07.12.2026» */
export function formatDateShort(iso: string): string {
  return shortDate.format(toDate(iso));
}

/** «7 грудня» */
export function formatDayMonth(iso: string): string {
  return dayMonth.format(toDate(iso));
}

export function formatNumber(value: number): string {
  return decimal.format(value);
}

/**
 * Українська множина: plural(1, ["запис", "записи", "записів"]) → «запис».
 * Форми беремо з argv, а категорію визначає Intl.PluralRules.
 */
export function plural(value: number, forms: readonly [string, string, string]): string {
  const category = plurals.select(value);
  if (category === "one") return forms[0];
  if (category === "few") return forms[1];
  return forms[2];
}

/** «3 записи» */
export function countLabel(value: number, forms: readonly [string, string, string]): string {
  return `${formatNumber(value)} ${plural(value, forms)}`;
}
