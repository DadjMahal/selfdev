/**
 * Підпис кількості записів українською з правильною множиною (T-136).
 * 1 → «запис», 2–4 → «записи», 5+ і 11–14 → «записів».
 */
export function totalLabelFor(
  count: number,
  words: { foundOne: string; foundFew: string; foundMany: string },
): string {
  const tail = count % 100;
  const last = count % 10;
  if (count === 1) return words.foundOne;
  if (tail >= 11 && tail <= 14) return words.foundMany.replace("{count}", String(count));
  if (last >= 2 && last <= 4) return words.foundFew.replace("{count}", String(count));
  return words.foundMany.replace("{count}", String(count));
}
