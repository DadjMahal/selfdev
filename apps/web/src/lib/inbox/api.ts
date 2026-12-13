"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { components } from "@/contracts/api";
import { api } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/keys";

export type InboxItem = components["schemas"]["InboxItem"];
export type Integration = components["schemas"]["Integration"];
export type InboxStatus = "open" | "done" | "all";
export type InboxAction = "task" | "journal" | "idea" | "archive";

export interface InboxFilters {
  status: InboxStatus;
  kind?: "task" | "journal" | "idea";
}

interface ListResponse {
  data: InboxItem[];
  meta: { next_cursor: string | null; total: number };
}

/** Групи статусів для чипів екрана: «скасоване» знову чекає рішення (T-324). */
const OPEN_STATUSES = new Set(["new", "needs_decision", "failed", "undone"]);
const DONE_STATUSES = new Set(["done", "archived"]);

/**
 * Список «Вхідних» (T-321). Запит один (status=all), а поділ на «чекають» і
 * «розібране» робимо тут: контракт відносить `undone` до розібраного, а людина
 * після «Скасувати дію» очікує побачити запис знову серед тих, що чекають.
 */
export function useInbox(filters: InboxFilters) {
  const params = new URLSearchParams({ status: "all", limit: "100" });
  if (filters.kind) params.set("kind", filters.kind);
  return useQuery({
    queryKey: queryKeys.inbox({ status: filters.status, kind: filters.kind ?? "" }),
    queryFn: () => api<ListResponse>("inbox", `/inbox?${params.toString()}`),
    select: (response) => {
      const data = response.data.filter((item) => {
        if (filters.status === "all") return true;
        if (filters.status === "open") return OPEN_STATUSES.has(item.status);
        return DONE_STATUSES.has(item.status);
      });
      return { data, meta: { ...response.meta, total: data.length } };
    },
  });
}

export function useIntegrations() {
  return useQuery({
    queryKey: queryKeys.integrations,
    queryFn: async () => {
      const body = await api<{ data: Integration[] }>("inbox", "/integrations");
      return body.data;
    },
  });
}

export interface CaptureInput {
  text: string;
  hint?: "task" | "journal" | "idea";
  due_date?: string;
  due_time?: string;
}

export function useCapture() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CaptureInput) =>
      api<InboxItem>("inbox", "/inbox", { method: "POST", json: input }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["inbox"] });
      void client.invalidateQueries({ queryKey: ["today"] });
      void client.invalidateQueries({ queryKey: ["tasks"] });
      void client.invalidateQueries({ queryKey: ["journal"] });
    },
  });
}

export interface ResolveInput {
  action: InboxAction;
  text?: string;
  due_date?: string;
  due_time?: string;
}

export function useResolve() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ResolveInput }) =>
      api<InboxItem>("inbox", `/inbox/${id}/resolve`, { method: "POST", json: input }),
    onSuccess: () => invalidateAll(client),
  });
}

export function useUndo() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<InboxItem>("inbox", `/inbox/${id}/undo`, { method: "POST" }),
    onSuccess: () => invalidateAll(client),
  });
}

export function useDeleteInbox() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<null>("inbox", `/inbox/${id}`, { method: "DELETE" }),
    onSuccess: () => invalidateAll(client),
  });
}

function invalidateAll(client: ReturnType<typeof useQueryClient>): void {
  void client.invalidateQueries({ queryKey: ["inbox"] });
  void client.invalidateQueries({ queryKey: ["today"] });
  void client.invalidateQueries({ queryKey: ["tasks"] });
  void client.invalidateQueries({ queryKey: ["journal"] });
}
