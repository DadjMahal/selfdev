"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { components } from "@/contracts/api";
import { api } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/keys";

export type Goal = components["schemas"]["Goal"];
export type Habit = components["schemas"]["Habit"];
export type Task = components["schemas"]["Task"];

function toQuery(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "" || value === false) continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

export function useGoals(params: { status?: string; horizon?: string } = {}) {
  return useQuery({
    queryKey: queryKeys.goals(params),
    queryFn: async () => {
      const response = await api<{ data: Goal[]; meta: { total: number } }>(
        "growth",
        `/growth/goals${toQuery({ ...params, limit: 100 })}`,
      );
      return response;
    },
  });
}

export function useGoal(id: string | null) {
  return useQuery({
    queryKey: ["goals", "one", id] as const,
    enabled: Boolean(id),
    queryFn: async () => {
      const response = await api<{ data: Goal }>("growth", `/growth/goals/${id}`);
      return response.data;
    },
  });
}

export function useHabits(params: { archived?: boolean; goal_id?: string } = {}) {
  return useQuery({
    queryKey: queryKeys.habits(params as Record<string, string | boolean | undefined>),
    queryFn: async () => {
      const response = await api<{ data: Habit[] }>(
        "growth",
        `/growth/habits${toQuery({ ...params, limit: 100 })}`,
      );
      return response.data;
    },
  });
}

export function useTasks(params: { status?: string; due?: string; goal_id?: string } = {}) {
  return useQuery({
    queryKey: queryKeys.tasks(params),
    queryFn: async () => {
      const response = await api<{ data: Task[]; meta: { total: number } }>(
        "growth",
        `/growth/tasks${toQuery({ ...params, limit: 100 })}`,
      );
      return response;
    },
  });
}

function useInvalidate() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: ["goals"] });
    void client.invalidateQueries({ queryKey: ["habits"] });
    void client.invalidateQueries({ queryKey: ["tasks"] });
    void client.invalidateQueries({ queryKey: ["today"] });
  };
}

export function useCreateGoal() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (input: Record<string, unknown>) => {
      const response = await api<{ data: Goal }>("growth", "/growth/goals", { method: "POST", json: input });
      return response.data;
    },
    onSuccess: invalidate,
  });
}

export function useUpdateGoal() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Record<string, unknown> }) => {
      const response = await api<{ data: Goal }>("growth", `/growth/goals/${id}`, {
        method: "PATCH",
        json: patch,
      });
      return response.data;
    },
    onSuccess: invalidate,
  });
}

export function useDeleteGoal() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (id: string) => {
      await api("growth", `/growth/goals/${id}`, { method: "DELETE" });
    },
    onSuccess: invalidate,
  });
}

export function useCreateHabit() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (input: Record<string, unknown>) => {
      const response = await api<{ data: Habit }>("growth", "/growth/habits", {
        method: "POST",
        json: input,
      });
      return response.data;
    },
    onSuccess: invalidate,
  });
}

export function useUpdateHabit() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Record<string, unknown> }) => {
      const response = await api<{ data: Habit }>("growth", `/growth/habits/${id}`, {
        method: "PATCH",
        json: patch,
      });
      return response.data;
    },
    onSuccess: invalidate,
  });
}

export function useCheckHabit() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, date, done }: { id: string; date: string; done: boolean }) => {
      const response = await api<{ data: Habit }>("growth", `/growth/habits/${id}/checkins/${date}`, {
        method: done ? "PUT" : "DELETE",
      });
      return response.data;
    },
    onSuccess: invalidate,
  });
}

export function useDeleteHabit() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (id: string) => {
      await api("growth", `/growth/habits/${id}`, { method: "DELETE" });
    },
    onSuccess: invalidate,
  });
}

export function useCreateTask() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (input: Record<string, unknown>) => {
      const response = await api<{ data: Task }>("growth", "/growth/tasks", { method: "POST", json: input });
      return response.data;
    },
    onSuccess: invalidate,
  });
}

export function useUpdateTask() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Record<string, unknown> }) => {
      const response = await api<{ data: Task }>("growth", `/growth/tasks/${id}`, {
        method: "PATCH",
        json: patch,
      });
      return response.data;
    },
    onSuccess: invalidate,
  });
}

export function useDeleteTask() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (id: string) => {
      await api("growth", `/growth/tasks/${id}`, { method: "DELETE" });
    },
    onSuccess: invalidate,
  });
}
