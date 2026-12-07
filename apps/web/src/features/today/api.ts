"use client";

import { useQuery } from "@tanstack/react-query";
import type { components } from "@/contracts/api";
import { api } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/keys";

export type TodaySummary = components["schemas"]["TodaySummary"];

/** Зведення дня: завдання, звички, цілі, рекомендації. Єдина точка доступу до GET /today. */
export function useToday(date?: string) {
  return useQuery({
    queryKey: queryKeys.today(date),
    queryFn: async () => {
      const search = date ? `?date=${encodeURIComponent(date)}` : "";
      const response = await api<{ data: TodaySummary }>("today", `/today${search}`);
      return response.data;
    },
  });
}
