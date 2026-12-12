/**
 * Нормалізація пошукового запиту (T-122): нижній регістр, однакові апострофи,
 * без зайвих пробілів. Потрібна, щоб «п'ять» і «п’ять» знаходили одне одного.
 */
export function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’ʼ`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** Чи збігається елемент із запитом (порожній запит збігається з усім). */
export function matchesQuery(haystack: string, query: string): boolean {
  const needle = normalizeSearch(query);
  if (needle.length === 0) return true;
  return normalizeSearch(haystack).includes(needle);
}
