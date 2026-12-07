import { uk, type Dictionary } from "./uk";

export type Locale = "uk";

/** Щоб додати мову: додати файл-словник тієї самої форми й рядок тут. */
export const dictionaries: Record<Locale, Dictionary> = {
  uk,
};

export const defaultLocale: Locale = "uk";

export function getDictionary(locale: Locale = defaultLocale): Dictionary {
  return dictionaries[locale];
}

export type { Dictionary };
