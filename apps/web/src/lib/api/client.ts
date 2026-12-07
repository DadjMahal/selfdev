// Єдина точка HTTP-доступу. Компоненти та хуки НЕ викликають fetch напряму.

import { baseUrl, type ApiModule } from "./config";
import { getDictionary } from "@/i18n";

/** RFC 9457 problem details (див. contracts/openapi.json → Problem). */
export interface Problem {
  type: string;
  title: string;
  status: number;
  detail?: string;
  errors?: Record<string, string[]>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly problem: Problem;

  constructor(status: number, problem: Problem) {
    super(problem.title);
    this.name = "ApiError";
    this.status = status;
    this.problem = problem;
  }
}

export interface ApiInit extends Omit<RequestInit, "body"> {
  /** Тіло запиту; серіалізується в JSON. */
  json?: unknown;
}

function origin(): string {
  // У браузері відносні URL працюють; на сервері (RSC, route handlers) потрібен абсолютний.
  if (typeof window !== "undefined") return "";
  return process.env.INTERNAL_ORIGIN ?? "http://localhost:3000";
}

export async function api<T>(module: ApiModule, path: string, init: ApiInit = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  const h = new Headers(headers);
  h.set("Accept", "application/json");
  if (json !== undefined) h.set("Content-Type", "application/json");

  const res = await fetch(origin() + baseUrl(module) + path, {
    ...rest,
    credentials: "include",
    headers: h,
    body: json !== undefined ? JSON.stringify(json) : undefined,
  });

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined;
  }

  if (!res.ok) {
    const fallback: Problem = {
      type: "about:blank",
      title: res.statusText || getDictionary().errors.apiTitle,
      status: res.status,
    };
    throw new ApiError(res.status, (data as Problem | undefined) ?? fallback);
  }
  return data as T;
}
