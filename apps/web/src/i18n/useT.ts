import { uk, type Dictionary } from "./uk";

const dictionary: Dictionary = uk;

/**
 * Єдина точка доступу до текстів інтерфейсу.
 * Хук (а не глобальна змінна) — щоб друга мова підключалась через контекст без змін у компонентах.
 */
export function useT(): Dictionary {
  return dictionary;
}
