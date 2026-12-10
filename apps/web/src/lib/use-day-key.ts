"use client";

import { useSyncExternalStore } from "react";

import { nowWithMock } from "@/lib/clock";
import { todayInZone } from "@/lib/dates";

/**
 * Поточна дата в поясі людини для ключа запиту «Сьогодні» (I-06, T-137).
 *
 * Момент береться з `lib/clock.ts` (там же враховується cookie `mock-now`),
 * а не з `new Date()` у компоненті. `useSyncExternalStore` дає коректний
 * серверний і клієнтський знімок без `setState` в ефекті.
 */
function subscribe(onChange: () => void): () => void {
  const onVisibility = () => {
    if (document.visibilityState === "visible") onChange();
  };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("focus", onChange);
  return () => {
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("focus", onChange);
  };
}

export function useDayKey(timeZone = "Europe/Kyiv"): string {
  const snapshot = () => todayInZone(nowWithMock(document.cookie), timeZone);
  const serverSnapshot = () => todayInZone(new Date(), timeZone);
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
