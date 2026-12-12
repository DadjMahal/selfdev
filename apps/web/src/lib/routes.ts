import type { Route } from "next";

/**
 * Маршрут із зовнішніх даних (посилання з моку, рекомендації AI).
 * Перевіряємо, що це рядок, який починається з «/», і приводимо до типу Next,
 * замість `as never` (T-137, I-13).
 */
export function toRoute(value: string | undefined | null, fallback: Route = "/today"): Route {
  if (typeof value === "string" && value.startsWith("/")) return value as Route;
  return fallback;
}
