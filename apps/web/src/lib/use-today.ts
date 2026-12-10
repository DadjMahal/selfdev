"use client";

import { useMe } from "@/features/me/api";
import { useDayKey } from "@/lib/use-day-key";

/**
 * Дата «сьогодні» в поясі людини (T-136, I-09).
 * Живе в lib/, щоб модулі не імпортували один одного заради дати.
 */
export function useTodayDate(): string {
  const { data: me } = useMe();
  return useDayKey(me?.timezone);
}
