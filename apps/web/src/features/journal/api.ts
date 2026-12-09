"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { components } from "@/contracts/api";
import { api } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/keys";

export type JournalEntry = components["schemas"]["JournalEntry"];
export type JournalSummary = components["schemas"]["JournalSummary"];
export type JournalKind = NonNullable<JournalEntry["kind"]>;

export interface JournalFilters {
  kind?: string;
  mood?: string;
  tag?: string;
  q?: string;
  from?: string;
  to?: string;
}

function toQuery(filters: JournalFilters & { cursor?: string; limit?: number }): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "" && value !== null) params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function useJournal(filters: JournalFilters = {}) {
  return useQuery({
    queryKey: queryKeys.journal(filters as Record<string, string>),
    queryFn: async () => {
      const response = await api<{ data: JournalEntry[]; meta: { next_cursor: string | null; total: number } }>(
        "journal",
        `/journal/entries${toQuery({ ...filters, limit: 25 })}`,
      );
      return response;
    },
  });
}

export function useJournalEntry(id: string | null) {
  return useQuery({
    queryKey: queryKeys.journalEntry(id ?? "new"),
    enabled: Boolean(id),
    queryFn: async () => {
      const response = await api<{ data: JournalEntry }>("journal", `/journal/entries/${id}`);
      return response.data;
    },
  });
}

export function useJournalSummary(from: string | null, to: string | null) {
  return useQuery({
    queryKey: ["journal", "summary", from ?? "", to ?? ""] as const,
    enabled: Boolean(from && to),
    queryFn: async () => {
      if (!from || !to) throw new Error("useJournalSummary: period is required");
      const response = await api<{ data: JournalSummary }>(
        "journal",
        `/journal/summary${toQuery({ from, to })}`,
      );
      return response.data;
    },
  });
}

export type JournalInput = {
  body_md: string;
  entry_date: string;
  title?: string | null;
  mood?: number | null;
  tags?: string[];
  kind?: JournalKind;
  visibility?: JournalEntry["visibility"];
  ai_access?: JournalEntry["ai_access"];
};

export function useCreateEntry() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: JournalInput) => {
      const response = await api<{ data: JournalEntry }>("journal", "/journal/entries", {
        method: "POST",
        json: input,
      });
      return response.data;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["journal"] });
      void client.invalidateQueries({ queryKey: ["today"] });
    },
  });
}

export function useUpdateEntry() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<JournalInput> }) => {
      const response = await api<{ data: JournalEntry }>("journal", `/journal/entries/${id}`, {
        method: "PATCH",
        json: patch,
      });
      return response.data;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["journal"] });
      void client.invalidateQueries({ queryKey: ["today"] });
    },
  });
}

export function useDeleteEntry() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api("journal", `/journal/entries/${id}`, { method: "DELETE" });
      return id;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["journal"] });
      void client.invalidateQueries({ queryKey: ["today"] });
    },
  });
}
