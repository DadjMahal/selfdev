import { z } from "zod";
import type { components } from "@/contracts/api";
import { nowIso, todayFor } from "./clock";
import { newId, type MockDb } from "./db";

type InboxItem = components["schemas"]["InboxItem"];
type Integration = components["schemas"]["Integration"];

export interface InboxRequest {
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  /** Шлях без префікса: `/inbox`, `/inbox/<id>/resolve` тощо. */
  segments: string[];
  query: URLSearchParams;
  body: unknown;
  now: Date;
  scenario: string;
}

export class InboxValidationFailed extends Error {
  readonly errors: Record<string, string[]>;

  constructor(errors: Record<string, string[]>) {
    super("Помилка валідації");
    this.errors = errors;
  }
}

const captureInput = z
  .object({
    text: z.string().min(1, "Текст обовʼязковий").max(4000),
    hint: z.enum(["task", "journal", "idea"]).optional(),
    due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Очікується дата у форматі YYYY-MM-DD").optional(),
    due_time: z.string().regex(/^\d{2}:\d{2}$/, "Очікується час у форматі HH:MM").optional(),
  })
  .strict();

const resolveInput = z
  .object({
    action: z.enum(["task", "journal", "idea", "archive"]),
    text: z.string().min(1, "Текст обовʼязковий").max(4000).optional(),
    due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    due_time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
    journal_kind: z.enum(["note", "reflection", "gratitude", "intention"]).optional(),
  })
  .strict();

function parse<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
  const result = schema.safeParse(body ?? {});
  if (result.success) return result.data;
  const errors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_";
    errors[key] = [...(errors[key] ?? []), issue.message];
  }
  throw new InboxValidationFailed(errors);
}

const OPEN = new Set(["new", "needs_decision", "failed"]);
const DONE = new Set(["done", "archived", "undone"]);
const RESOLVABLE = new Set(["new", "needs_decision", "failed", "undone", "archived"]);

const ok = (data: unknown) => ({ status: 200, body: { data } });
const created = (data: unknown) => ({ status: 201, body: { data } });
const problem = (status: number, title: string, detail: string, errors?: Record<string, string[]>) => ({
  status,
  body: { type: `urn:mizh-svitamy:error:${status}`, title, status, detail, errors },
});

/** Виконати дію за підказкою людини або помічника: створити обʼєкт і закрити запис. */
function applyAction(item: InboxItem, action: "task" | "journal" | "idea", text: string, store: MockDb, now: Date, extra?: { due_date?: string; due_time?: string; journal_kind?: string }): InboxItem {
  const stamp = nowIso(now);
  if (action === "task") {
    const id = newId();
    store.tasks = [
      {
        id,
        workspace_id: store.workspaceId,
        visibility: "private",
        ai_access: "allowed",
        created_at: stamp,
        updated_at: stamp,
        title: text,
        notes: null,
        due_date: extra?.due_date ?? item.due_date ?? null,
        status: "todo",
        priority: 3,
        goal_id: null,
        completed_at: null,
      } as (typeof store.tasks)[number],
      ...store.tasks,
    ];
    return {
      ...item,
      status: "done",
      kind: "task",
      updated_at: stamp,
      due_date: extra?.due_date ?? item.due_date ?? null,
      due_time: extra?.due_time ?? item.due_time ?? null,
      result: { type: "task", id, label: text, route: "/growth/tasks" },
      result_url: "/growth/tasks",
      error: null,
    };
  }

  const id = newId();
  const entryDate = todayFor(store.me.timezone, now);
  store.entries = [
    {
      id,
      workspace_id: store.workspaceId,
      visibility: "private",
      ai_access: "allowed",
      created_at: stamp,
      updated_at: stamp,
      title: null,
      body_md: text,
      entry_date: entryDate,
      mood: null,
      tags: [],
      kind: action === "idea" ? "idea" : (extra?.journal_kind ?? "note"),
      is_deleted: false,
    } as (typeof store.entries)[number],
    ...store.entries,
  ];
  return {
    ...item,
    status: "done",
    kind: action,
    updated_at: stamp,
    result: { type: "journal_entry", id, label: text, route: action === "idea" ? "/journal" : `/journal/${id}` },
    result_url: action === "idea" ? "/journal" : `/journal/${id}`,
    error: null,
  };
}

/** Прибрати створений обʼєкт під час скасування дії. */
function removeResult(item: InboxItem, store: MockDb): void {
  const id = item.result?.id;
  if (!id) return;
  if (item.kind === "task") store.tasks = store.tasks.filter((task) => task.id !== id);
  else store.entries = store.entries.filter((entry) => entry.id !== id);
}

const integrations = (): Integration[] => [
  { id: "telegram", configured: false, last_ok_at: null, detail: null },
  { id: "todoist", configured: false, last_ok_at: null, detail: null },
  { id: "llm", configured: false, last_ok_at: null, detail: null },
  { id: "stt", configured: false, last_ok_at: null, detail: null },
];

/** Маршрути `/inbox…` і `/integrations` мок-API. */
export function inboxRoutes(request: InboxRequest, store: MockDb) {
  const { method, segments, query, scenario } = request;
  const [resource, id, action] = segments;

  if (resource === "integrations" && method === "GET") return ok(integrations());

  if (resource !== "inbox") return null;

  if (method === "GET" && !id) {
    const status = query.get("status") ?? "open";
    const kind = query.get("kind");
    const all = scenario === "empty" ? [] : store.inbox;
    const filtered = all.filter((item) => {
      if (status === "open" && !OPEN.has(item.status)) return false;
      if (status === "done" && !DONE.has(item.status)) return false;
      if (kind && item.kind !== kind) return false;
      return true;
    });
    const sorted = [...filtered].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    const limit = Math.min(Math.max(Number(query.get("limit") ?? 25) || 25, 1), 100);
    const cursor = query.get("cursor");
    const start = cursor ? sorted.findIndex((item) => item.id === cursor) + 1 : 0;
    const slice = sorted.slice(start, start + limit);
    return {
      status: 200,
      body: {
        data: slice,
        meta: { next_cursor: start + limit < sorted.length ? (slice[slice.length - 1]?.id ?? null) : null, total: sorted.length },
      },
    };
  }

  if (method === "POST" && !id) {
    const input = parse(captureInput, request.body);
    if (input.due_time && !input.due_date) {
      return problem(422, "Помилка валідації", "Час без дати неможливий", { due_time: ["Потрібна дата"] });
    }
    const stamp = nowIso(request.now);
    let item: InboxItem = {
      id: newId(),
      created_at: stamp,
      updated_at: stamp,
      source: "web",
      input: "text",
      text: input.text,
      duration_s: null,
      status: "new",
      kind: null,
      question: null,
      suggested: null,
      result: null,
      result_url: null,
      due_date: input.due_date ?? null,
      due_time: input.due_time ?? null,
      error: null,
    };
    if (input.hint) {
      item = applyAction(item, input.hint, input.text, store, request.now, {
        due_date: input.due_date,
        due_time: input.due_time,
      });
    }
    store.inbox = [item, ...store.inbox];
    return created(item);
  }

  const item = store.inbox.find((entry) => entry.id === id);
  if (id && !item) return problem(404, "Не знайдено", "Запис «Вхідних» не існує");

  if (method === "DELETE" && id) {
    store.inbox = store.inbox.filter((entry) => entry.id !== id);
    return { status: 204 };
  }

  if (method === "POST" && action === "resolve" && item) {
    if (!RESOLVABLE.has(item.status)) {
      return problem(422, "Дію вже виконано", "Цей запис уже розібрано — спершу скасуйте дію");
    }
    const input = parse(resolveInput, request.body);
    const text = input.text ?? item.text;
    const next =
      input.action === "archive"
        ? { ...item, status: "archived" as const, kind: null, updated_at: nowIso(request.now) }
        : applyAction(item, input.action, text, store, request.now, {
            due_date: input.due_date,
            due_time: input.due_time,
            journal_kind: input.journal_kind,
          });
    store.inbox = store.inbox.map((entry) => (entry.id === item.id ? next : entry));
    return ok(next);
  }

  if (method === "POST" && action === "undo" && item) {
    if (item.status !== "done") {
      return problem(422, "Немає що скасовувати", "Скасувати можна лише виконану дію");
    }
    removeResult(item, store);
    const next: InboxItem = {
      ...item,
      status: "undone",
      kind: null,
      result: null,
      result_url: null,
      updated_at: nowIso(request.now),
    };
    store.inbox = store.inbox.map((entry) => (entry.id === item.id ? next : entry));
    return ok(next);
  }

  if (method === "GET" && id && item) return ok(item);

  return problem(404, "Немає такої дії", `${method} ${segments.join("/")} не реалізовано у мок-API`);
}
