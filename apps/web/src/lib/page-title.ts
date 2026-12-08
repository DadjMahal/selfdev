"use client";

import { useSyncExternalStore } from "react";

/**
 * Назва поточної сторінки для крихт. Сторінка сама повідомляє назву через
 * `SetPageTitle`, тому `Breadcrumbs` не тримає списку відомих сторінок.
 *
 * Використовуємо зовнішнє сховище (як для теми), щоб уникнути setState
 * всередині ефекту й зайвих перемальовувань.
 */
let currentTitle: string | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

export function setPageTitle(title: string | null): void {
  if (currentTitle === title) return;
  currentTitle = title;
  notify();
}

export function subscribePageTitle(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getPageTitle(): string | null {
  return currentTitle;
}

export function usePageTitle(): string | null {
  return useSyncExternalStore(subscribePageTitle, getPageTitle, () => null);
}
