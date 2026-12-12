/*
 * Чиста математика підсумків щоденника (T-145): межі періоду, зсув на
 * попередній/наступний, порівняння й геометрія графіка настрою.
 * Усі дати — рядки ISO YYYY-MM-DD, тому тести не залежать від машини.
 */
import { addDays, daysBetween, endOfMonth, endOfWeek, startOfMonth, startOfWeek } from "@/lib/dates";

export type SummaryPeriod = "week" | "month" | "custom";

export interface Range {
  from: string;
  to: string;
}

/* Межі періоду: тиждень пн–нд, місяць повний, «свій» — як задав».
 * Для «свого» без другої дати беремо тиждень, щоб екран не був порожній. */
export function periodRange(period: SummaryPeriod, anchor: string, custom?: Partial<Range>): Range {
  if (period === "month") return { from: startOfMonth(anchor), to: endOfMonth(anchor) };
  if (period === "custom" && custom?.from && custom.to && custom.from <= custom.to) {
    return { from: custom.from, to: custom.to };
  }
  return { from: startOfWeek(anchor), to: endOfWeek(anchor) };
}

/* Зсув опорної дати: тиждень — на 7 днів, місяць — на календарний місяць. */
export function shiftAnchor(period: SummaryPeriod, anchor: string, delta: number): string {
  if (period !== "month") return addDays(anchor, 7 * delta);
  const step = delta >= 0 ? 1 : -1;
  let date = anchor;
  for (let index = 0; index < Math.abs(delta); index += 1) {
    date = step > 0 ? addDays(endOfMonth(date), 1) : addDays(startOfMonth(date), -1);
  }
  return date;
}

/* Попередній період такої самої довжини — для порівняння другим запитом. */
export function previousRange(range: Range): Range {
  const length = daysBetween(range.from, range.to) + 1;
  const to = addDays(range.from, -1);
  return { from: addDays(to, -(length - 1)), to };
}

/* Скільки днів у періоді включно. */
export function rangeLength(range: Range): number {
  return daysBetween(range.from, range.to) + 1;
}

/* Різниця у відсотках; коли попередній період порожній — null, а не нескінченність. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 100);
}

/* Порівняння періодів словами (T-203): напрямок і величина без оцінки. */
export type ChangeDirection = "up" | "down" | "same";

export interface Change {
  direction: ChangeDirection;
  amount: number;
}

export function changeOf(current: number, previous: number): Change {
  const diff = current - previous;
  if (Math.abs(diff) < 1e-9) return { direction: "same", amount: 0 };
  return { direction: diff > 0 ? "up" : "down", amount: Math.abs(diff) };
}

/* Настрій порівнюємо з точністю до десятих; без одного з періодів — не порівнюємо. */
export function moodChangeOf(current: number | null, previous: number | null): Change | null {
  if (current === null || previous === null) return null;
  const round = (value: number) => Math.round(value * 10) / 10;
  const change = changeOf(round(current), round(previous));
  /* Різниця десяткових дробів у двійковій системі дає 0.39999999 — округлюємо. */
  return { direction: change.direction, amount: Math.round(change.amount * 10) / 10 };
}

export interface MoodPoint {
  date: string;
  mood: number;
  x: number;
  y: number;
}

/*
 * Геометрія графіка настрою: x — рівномірно по днях періоду, y — від 1 до 5
 * зверху вниз. Точки поза періодом відкидаємо, щоб лінія не виходила за рамку.
 */
export function chartPoints(
  moodByDay: readonly { date: string; mood: number }[],
  range: Range,
  size: { width: number; height: number },
  padding = 8,
): MoodPoint[] {
  const length = rangeLength(range);
  const innerWidth = size.width - padding * 2;
  const innerHeight = size.height - padding * 2;

  return moodByDay
    .filter((day) => day.date >= range.from && day.date <= range.to)
    .map((day) => {
      const index = daysBetween(range.from, day.date);
      const ratio = length > 1 ? index / (length - 1) : 0;
      const mood = Math.min(5, Math.max(1, day.mood));
      return {
        date: day.date,
        mood,
        x: padding + ratio * innerWidth,
        y: padding + (1 - (mood - 1) / 4) * innerHeight,
      };
    });
}

/* Ламана для <polyline>: «x,y x,y». Порожній список дає порожній рядок. */
export function polyline(points: readonly MoodPoint[]): string {
  return points.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
}
