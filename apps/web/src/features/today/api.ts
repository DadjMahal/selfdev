"use client";

import { useQuery } from "@tanstack/react-query";
import type { components } from "@/contracts/api";
import { api } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/keys";
import { useDayKey } from "@/lib/use-day-key";

export type TodaySummary = components["schemas"]["TodaySummary"];

/**
 * Зведення дня: намір, завдання, звички, цілі, рекомендації.
 * Єдина точка доступу до GET /today.
 *
 * Ключ запиту містить дату, тож після опівночі (або повернення на вкладку)
 * зведення перезапитується саме, без перезавантаження сторінки.
 */
export function useToday(timeZone?: string, dateOverride?: string) {
  const dayKey = useDayKey(timeZone);
  const date = dateOverride ?? dayKey;

  return useQuery({
    queryKey: queryKeys.today(date),
    queryFn: async () => {
      const response = await api<{ data: TodaySummary }>("today", `/today?date=${encodeURIComponent(date)}`);
      return response.data;
    },
  });
}
