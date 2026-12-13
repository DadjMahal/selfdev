/** Ключі запитів TanStack Query: одна схема на весь застосунок. */
export const queryKeys = {
  me: ["me"] as const,
  // Мітка версії зі службової перевірки (T-140).
  service: ["service", "health"] as const,
  today: (date?: string) => ["today", date ?? "current"] as const,
  journal: (params?: Record<string, string | number | boolean | undefined>) =>
    ["journal", params ?? {}] as const,
  journalEntry: (id: string) => ["journal", "entry", id] as const,
  goals: (params?: Record<string, string | number | boolean | undefined>) => ["goals", params ?? {}] as const,
  goal: (id: string) => ["goals", "item", id] as const,
  habits: (params?: Record<string, string | number | boolean | undefined>) => ["habits", params ?? {}] as const,
  tasks: (params?: Record<string, string | number | boolean | undefined>) => ["tasks", params ?? {}] as const,
  inbox: (params?: Record<string, string | number | boolean | undefined>) => ["inbox", params ?? {}] as const,
  integrations: ["integrations"] as const,
};
