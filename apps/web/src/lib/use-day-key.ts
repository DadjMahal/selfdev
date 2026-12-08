"use client";

import { useEffect, useState } from "react";
import { todayInZone } from "@/lib/dates";

/**
 * Поточна дата в поясі людини для ключа запиту «Сьогодні».
 *
 * Коли вкладка повертається у фокус після зміни дня, ключ змінюється і зведення
 * дня перезапитується. Сам компонент не викликає `new Date()` — дата береться
 * з помічника `lib/dates.ts` (правило 4 у `tasks/SPRINT-01.md`).
 */
export function useDayKey(timeZone = "Europe/Kyiv"): string {
  const [day, setDay] = useState(() => todayInZone(new Date(), timeZone));

  useEffect(() => {
    const refresh = () => setDay(todayInZone(new Date(), timeZone));
    refresh();
    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", refresh);
    };
  }, [timeZone]);

  return day;
}
