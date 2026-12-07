"use client";

import { useQuery } from "@tanstack/react-query";
import type { components } from "@/contracts/api";
import { api } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/keys";

export type Me = components["schemas"]["Me"];

/** Профіль поточної користувачки. Єдина точка доступу до GET /me. */
export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: async () => {
      const response = await api<{ data: Me }>("me", "/me");
      return response.data;
    },
  });
}
