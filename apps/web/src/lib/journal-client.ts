import type { components } from "@/contracts/api";
import { api } from "@/lib/api/client";

export type JournalEntry = components["schemas"]["JournalEntry"];
export type JournalSummary = components["schemas"]["JournalSummary"];

/**
 * Виклики API щоденника на рівні lib/ (T-136, I-09).
 * Модулі, яким потрібен запис або підсумки (наприклад, тижневий огляд),
 * користуються ними напряму, а не імпортують features/journal.
 */
export interface JournalEntryInput {
  body_md: string;
  entry_date: string;
  title?: string | null;
  mood?: number | null;
  tags?: string[];
  kind?: string;
  visibility?: string;
  ai_access?: string;
}

export async function createJournalEntry(input: JournalEntryInput): Promise<JournalEntry> {
  const response = await api<{ data: JournalEntry }>("journal", "/journal/entries", {
    method: "POST",
    json: input,
  });
  return response.data;
}

export async function fetchJournalSummary(from: string, to: string): Promise<JournalSummary> {
  const query = new URLSearchParams({ from, to }).toString();
  const response = await api<{ data: JournalSummary }>("journal", `/journal/summary?${query}`);
  return response.data;
}
