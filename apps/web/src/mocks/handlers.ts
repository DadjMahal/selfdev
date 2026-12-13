import { z } from "zod";
import { uk as ukErrors } from "zod/locales";
import type { components } from "@/contracts/api";
import { clockNow, nowIso, todayFor } from "./clock";
import { db as defaultDb, hydrateGoal, hydrateHabit, newId, type MockDb } from "./db";
import type { Scenario } from "./scenarios";
import { InboxValidationFailed, inboxRoutes } from "./inbox";

type JournalEntry = components["schemas"]["JournalEntry"];
type Goal = components["schemas"]["Goal"];
type Habit = components["schemas"]["Habit"];
type Task = components["schemas"]["Task"];
type Problem = components["schemas"]["Problem"];
type TodaySummary = components["schemas"]["TodaySummary"];
type ObjectRef = components["schemas"]["ObjectRef"];

export type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export interface MockRequest {
  method: HttpMethod;
  /** Шлях без префікса, наприклад `/journal/entries/01J...`. */
  path: string;
  query?: URLSearchParams;
  body?: unknown;
  scenario?: Scenario;
  /** Поточний час запиту; типово справжній. Тести й знімки передають свій. */
  now?: Date;
}

export interface MockResponse {
  status: number;
  body?: unknown;
}

// Повідомлення валідації українською, як і решта тексту інтерфейсу.
z.config(ukErrors());

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Очікується дата у форматі YYYY-MM-DD");
const visibility = z.enum(["private", "workspace", "shared", "public"]);
const aiAccess = z.enum(["none", "on_request", "allowed"]);
const journalKind = z.enum(["note", "reflection", "dream", "gratitude", "idea", "intention"]);
const goalStatus = z.enum(["active", "paused", "achieved", "dropped"]);
const taskStatus = z.enum(["todo", "doing", "done"]);
const cadence = z.enum(["daily", "weekly"]);

const milestone = z
  .object({
    id: z.string(),
    title: z.string().min(1),
    done: z.boolean(),
    due_date: isoDate.nullable().optional(),
  })
  .strict();

const journalInput = z
  .object({
    title: z.string().nullable().optional(),
    body_md: z.string().min(1, "Текст запису обовʼязковий"),
    entry_date: isoDate,
    mood: z.number().int().min(1).max(5).nullable().optional(),
    tags: z.array(z.string()).optional(),
    kind: journalKind.optional(),
    visibility: visibility.optional(),
    ai_access: aiAccess.optional(),
  })
  .strict();

const journalPatch = journalInput.partial().strict();

const goalInput = z
  .object({
    title: z.string().min(1, "Назва обовʼязкова"),
    why: z.string().nullable().optional(),
    horizon: z.enum(["long", "short"]),
    area: z.string().nullable().optional(),
    target_date: isoDate.nullable().optional(),
    status: goalStatus.optional(),
    milestones: z.array(milestone).optional(),
    visibility: visibility.optional(),
    ai_access: aiAccess.optional(),
  })
  .strict();

const goalPatch = goalInput.partial().strict();

const habitInput = z
  .object({
    title: z.string().min(1, "Назва обовʼязкова"),
    cadence,
    times_per_period: z.number().int().min(1).max(7).optional(),
    goal_id: z.string().nullable().optional(),
    is_archived: z.boolean().optional(),
    visibility: visibility.optional(),
    ai_access: aiAccess.optional(),
  })
  .strict();

const habitPatch = habitInput.partial().strict();

const taskInput = z
  .object({
    title: z.string().min(1, "Назва обовʼязкова"),
    notes: z.string().nullable().optional(),
    due_date: isoDate.nullable().optional(),
    status: taskStatus.optional(),
    priority: z.number().int().min(1).max(4).optional(),
    goal_id: z.string().nullable().optional(),
    visibility: visibility.optional(),
    ai_access: aiAccess.optional(),
  })
  .strict();

const taskPatch = taskInput.partial().strict();

const captureInput = z
  .object({
    kind: z.enum(["note", "task", "idea"]),
    text: z.string().min(1, "Текст обовʼязковий"),
  })
  .strict();

class ValidationFailed extends Error {
  readonly errors: Record<string, string[]>;

  constructor(errors: Record<string, string[]>) {
    super("Помилка валідації");
    this.errors = errors;
  }
}

function parseOrThrow<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
  const result = schema.safeParse(body ?? {});
  if (result.success) return result.data;

  const errors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_";
    errors[key] = [...(errors[key] ?? []), issue.message];
  }
  throw new ValidationFailed(errors);
}

function problem(status: number, title: string, detail?: string, errors?: Record<string, string[]>): Problem {
  return { type: `urn:mizh-svitamy:error:${status}`, title, status, detail, errors };
}

const ok = (data: unknown): MockResponse => ({ status: 200, body: { data } });
const created = (data: unknown): MockResponse => ({ status: 201, body: { data } });
const notFound = (what: string): MockResponse => ({
  status: 404,
  body: problem(404, "Не знайдено", `${what} не існує`),
});

interface PageResult {
  data: unknown[];
  meta: { next_cursor: string | null; total: number };
}

function paginate<T extends { id: string }>(items: T[], query: URLSearchParams): PageResult {
  const limitRaw = Number(query.get("limit") ?? 25);
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.trunc(limitRaw), 1), 100) : 25;
  const cursor = query.get("cursor");
  const start = cursor ? items.findIndex((item) => item.id === cursor) + 1 : 0;
  const slice = items.slice(start, start + limit);
  const hasMore = start + limit < items.length;
  return {
    data: slice,
    meta: {
      next_cursor: hasMore ? (slice[slice.length - 1]?.id ?? null) : null,
      total: items.length,
    },
  };
}

function listResponse(result: PageResult): MockResponse {
  return { status: 200, body: result };
}

function matchesQuery(entry: JournalEntry, query: URLSearchParams): boolean {
  const from = query.get("from");
  const to = query.get("to");
  const tag = query.get("tag");
  const text = query.get("q");
  const kinds = parseEnumList(query, "kind", journalKind.options);
  const mood = parseEnumParam(query, "mood", ["1", "2", "3", "4", "5"]);

  if (from && entry.entry_date < from) return false;
  if (to && entry.entry_date > to) return false;
  if (tag && !entry.tags.includes(tag)) return false;
  if (kinds.length > 0 && !kinds.includes(entry.kind)) return false;
  if (mood !== null && entry.mood !== Number(mood)) return false;
  if (text) {
    const haystack = `${entry.title ?? ""} ${entry.body_md}`.toLowerCase();
    if (!haystack.includes(text.toLowerCase())) return false;
  }
  return true;
}

/** Перелік значень параметра-переліку через кому; невідоме значення — 422. */
function parseEnumList<T extends string>(query: URLSearchParams, name: string, allowed: readonly T[]): T[] {
  const raw = query.get(name);
  if (!raw) return [];
  const values = raw
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const unknown = values.filter((value) => !allowed.includes(value as T));
  if (unknown.length > 0) {
    throw new ValidationFailed({ [name]: [`Допустимі значення: ${allowed.join(", ")}`] });
  }
  return values as T[];
}

/** Одне значення параметра-переліку; порожнє — null, невідоме — 422. */
function parseEnumParam<T extends string>(query: URLSearchParams, name: string, allowed: readonly T[]): T | null {
  const raw = query.get(name);
  if (raw === null || raw === "") return null;
  if (!allowed.includes(raw as T)) {
    throw new ValidationFailed({ [name]: [`Допустимі значення: ${allowed.join(", ")}`] });
  }
  return raw as T;
}

function parseBooleanParam(query: URLSearchParams, name: string): boolean | null {
  const raw = query.get(name);
  if (raw === null || raw === "") return null;
  if (raw !== "true" && raw !== "false") {
    throw new ValidationFailed({ [name]: ["Очікується true або false"] });
  }
  return raw === "true";
}

function parseDateParam(query: URLSearchParams, name: string): string | null {
  const raw = query.get(name);
  if (raw === null || raw === "") return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    throw new ValidationFailed({ [name]: ["Очікується дата у форматі YYYY-MM-DD"] });
  }
  return raw;
}

function daysBetween(from: string, to: string): number {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000);
}

function buildJournalSummary(store: MockDb, query: URLSearchParams, scenario = "default"): MockResponse {
  const from = parseDateParam(query, "from");
  const to = parseDateParam(query, "to");
  if (!from) throw new ValidationFailed({ from: ["Параметр обовʼязковий"] });
  if (!to) throw new ValidationFailed({ to: ["Параметр обовʼязковий"] });
  if (from > to) throw new ValidationFailed({ to: ["Кінець періоду раніший за початок"] });
  if (daysBetween(from, to) > 365) {
    throw new ValidationFailed({ to: ["Період не може бути довшим за 366 днів"] });
  }

  /* Демо-стан «порожньо» стосується і підсумків (T-203): порожній період. */
  const entries =
    scenario === "empty"
      ? []
      : store.entries.filter((entry) => entry.entry_date >= from && entry.entry_date <= to);

  const byDay = new Map<string, { count: number; moods: number[] }>();
  const tagCounts = new Map<string, number>();
  const kindCounts = new Map<string, number>();
  let words = 0;
  let aiVisible = 0;

  for (const entry of entries) {
    const day = byDay.get(entry.entry_date) ?? { count: 0, moods: [] as number[] };
    day.count += 1;
    if (entry.mood != null) day.moods.push(entry.mood);
    byDay.set(entry.entry_date, day);
    words += entry.word_count ?? wordCount(entry.body_md);
    if (entry.ai_access !== "none") aiVisible += 1;
    for (const tag of entry.tags) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    kindCounts.set(entry.kind, (kindCounts.get(entry.kind) ?? 0) + 1);
  }

  const days = [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const moodByDay = days
    .filter(([, value]) => value.moods.length > 0)
    .map(([date, value]) => ({
      date,
      mood:
        Math.round(
          (value.moods.reduce((sum: number, mood: number) => sum + mood, 0) / value.moods.length) * 10,
        ) / 10,
    }));

  const allMoods = entries.flatMap((entry) => (entry.mood == null ? [] : [entry.mood]));
  const constantKinds = journalKind.options;

  const summary: components["schemas"]["JournalSummary"] = {
    from,
    to,
    entries_count: entries.length,
    words_count: words,
    days_with_entries: days.map(([date, value]) => ({ date, count: value.count })),
    mood_by_day: moodByDay,
    mood_avg:
      allMoods.length === 0
        ? null
        : Math.round(
            (allMoods.reduce((sum: number, mood: number) => sum + mood, 0) / allMoods.length) * 10,
          ) / 10,
    top_tags: [...tagCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "uk"))
      .slice(0, 10)
      .map(([tag, count]) => ({ tag, count })),
    kinds: constantKinds
      .filter((kind) => (kindCounts.get(kind) ?? 0) > 0)
      .map((kind) => ({ kind, count: kindCounts.get(kind) ?? 0 })),
    ai_visible_count: aiVisible,
  };

  return ok(summary);
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function buildToday(store: MockDb, date: string, empty = false): TodaySummary {
  // Сценарій `empty` (T-121): порожній день для першого запуску.
  if (empty) {
    return {
      date,
      greeting: "Доброго ранку. Що сьогодні важливо?",
      intention: null,
      tasks: [],
      habits: [],
      goals: [],
      recommendations: [],
      upcoming: [],
    };
  }
  const tasks = store.tasks
    .filter((task) => task.status !== "done")
    .filter((task) => !task.due_date || task.due_date <= date)
    .sort((a, b) => a.priority - b.priority)
    .slice(0, 6);

  const habits = store.habits
    .filter((habit) => !habit.is_archived)
    .map((habit) => hydrateHabit(habit, store, date));

  const goals = store.goals
    .filter((goal) => goal.status === "active")
    .slice(0, 3)
    .map(hydrateGoal);

  const refs: ObjectRef[] = [
    { type: "goal", id: goals[0]?.id ?? newId(), label: goals[0]?.title ?? "Ціль", route: "/growth" },
    {
      type: "habit",
      id: habits[0]?.id ?? newId(),
      label: habits[0]?.title ?? "Звичка",
      route: "/growth",
    },
  ];

  return {
    date,
    greeting: "Доброго ранку. Що сьогодні важливо?",
    intention: store.entries.find((entry) => entry.kind === "intention" && entry.entry_date === date) ?? null,
    tasks,
    habits,
    goals,
    recommendations: [
      {
        id: newId(),
        text: `Одна дія для «${goals[0]?.title ?? "головної цілі"}» сьогодні.`,
        reason: "Ти відкривала цю ціль найчастіше за останній тиждень.",
        refs,
        agent: "personal-assistant",
      },
      {
        id: newId(),
        text: `Повернутися до «${habits[0]?.title ?? "звички"}» — сьогодні ще не відмічено.`,
        reason: "Ця практика тримає найдовшу серію в щоденнику.",
        refs: [refs[1] as ObjectRef],
        agent: "growth-coach",
      },
    ],
    upcoming: [
      {
        at: `${date}T18:00:00.000Z`,
        title: "Вечір без назви: вільний час",
        ref: { type: "event", id: newId(), label: "Вечір без назви", route: "/events" },
      },
      {
        at: `${date}T10:00:00.000Z`,
        title: "Щотижневий огляд",
        ref: { type: "habit", id: habits[0]?.id ?? newId(), label: "Щотижневий огляд", route: "/growth" },
      },
    ],
    journal_prompt: "Що сьогодні варто запамʼятати?",
  };
}

function capture(store: MockDb, body: unknown, requestNow: Date): MockResponse {
  const input = parseOrThrow(captureInput, body);
  const timestamp = nowIso(requestNow);

  if (input.kind === "task") {
    const task: Task = {
      id: newId(),
      workspace_id: store.workspaceId,
      visibility: "private",
      ai_access: "allowed",
      created_at: timestamp,
      updated_at: timestamp,
      title: input.text.slice(0, 160),
      notes: null,
      due_date: null,
      status: "todo",
      priority: 3,
      goal_id: null,
      completed_at: null,
    };
    store.tasks.unshift(task);
    return created({
      type: "task",
      id: task.id,
      label: task.title,
      route: "/growth",
      refs: [],
    } satisfies ObjectRef & { refs: never[] });
  }

  const entry: JournalEntry = {
    id: newId(),
    workspace_id: store.workspaceId,
    visibility: "private",
    ai_access: "none",
    created_at: timestamp,
    updated_at: timestamp,
    title: null,
    body_md: input.text,
    entry_date: todayFor(store.me.timezone, requestNow),
    mood: null,
    tags: input.kind === "idea" ? ["ідея"] : [],
    kind: input.kind === "idea" ? "idea" : "note",
    word_count: wordCount(input.text),
    shared_to_inbox: false,
  };
  store.entries.unshift(entry);
  return created({
    type: "journal_entry",
    id: entry.id,
    label: entry.body_md.slice(0, 60),
    route: "/journal",
    refs: [],
  } satisfies ObjectRef & { refs: never[] });
}

function assertIntentionUnique(store: MockDb, entryDate: string, exceptId?: string): void {
  const clash = store.entries.find(
    (entry) => entry.kind === "intention" && entry.entry_date === entryDate && entry.id !== exceptId,
  );
  if (clash) {
    throw new ValidationFailed({ entry_date: ["Намір дня на цю дату вже є"] });
  }
}

function journalRoutes(
  method: HttpMethod,
  segments: string[],
  request: MockRequest,
  store: MockDb,
  _today: string,
  now: Date,
): MockResponse {
  const query = request.query ?? new URLSearchParams();
  const id = segments[2];

  if (!id && method === "GET" && segments[2] === undefined && segments.length === 2) {
    const scenario = request.scenario ?? "default";
    const entries = scenario === "empty" ? [] : store.entries.filter((entry) => matchesQuery(entry, query));
    const sorted = [...entries].sort((a, b) => (a.entry_date < b.entry_date ? 1 : -1));
    return listResponse(paginate(sorted, query));
  }

  if (!id && method === "POST") {
    const input = parseOrThrow(journalInput, request.body);
    if ((input.kind ?? "note") === "intention") assertIntentionUnique(store, input.entry_date);
    const timestamp = nowIso(now);
    const entry: JournalEntry = {
      id: newId(),
      workspace_id: store.workspaceId,
      visibility: input.visibility ?? "private",
      ai_access: input.ai_access ?? "none",
      created_at: timestamp,
      updated_at: timestamp,
      title: input.title ?? null,
      body_md: input.body_md,
      entry_date: input.entry_date,
      mood: input.mood ?? null,
      tags: input.tags ?? [],
      kind: input.kind ?? "note",
      word_count: wordCount(input.body_md),
      shared_to_inbox: false,
    };
    store.entries.unshift(entry);
    return created(entry);
  }

  const entry = store.entries.find((item) => item.id === id);
  if (!entry) return notFound("Запис");

  if (method === "GET") return ok(entry);

  if (method === "PATCH") {
    const input = parseOrThrow(journalPatch, request.body);
    const nextKind = input.kind ?? entry.kind;
    const nextDate = input.entry_date ?? entry.entry_date;
    if (nextKind === "intention") assertIntentionUnique(store, nextDate, entry.id);
    Object.assign(entry, input, {
      updated_at: nowIso(now),
      word_count: input.body_md ? wordCount(input.body_md) : entry.word_count,
    });
    return ok(entry);
  }

  if (method === "DELETE") {
    store.entries = store.entries.filter((item) => item.id !== id);
    return { status: 204 };
  }

  return notFound("Дія");
}

function goalsRoutes(
  method: HttpMethod,
  segments: string[],
  request: MockRequest,
  store: MockDb,
  _today: string,
  now: Date,
): MockResponse {
  const query = request.query ?? new URLSearchParams();
  const id = segments[2];

  if (!id && method === "GET") {
    const status = parseEnumParam(query, "status", goalStatus.options);
    const horizon = parseEnumParam(query, "horizon", ["long", "short"] as const);
    const scenario = request.scenario ?? "default";
    const goals =
      scenario === "empty"
        ? []
        : store.goals
            .filter((goal) => (status ? goal.status === status : true))
            .filter((goal) => (horizon ? goal.horizon === horizon : true))
            .map(hydrateGoal);
    return listResponse(paginate(goals, query));
  }

  if (!id && method === "POST") {
    const input = parseOrThrow(goalInput, request.body);
    const timestamp = nowIso(now);
    const goal: Goal = hydrateGoal({
      id: newId(),
      workspace_id: store.workspaceId,
      visibility: input.visibility ?? "private",
      ai_access: input.ai_access ?? "none",
      created_at: timestamp,
      updated_at: timestamp,
      title: input.title,
      why: input.why ?? null,
      horizon: input.horizon,
      area: input.area ?? null,
      target_date: input.target_date ?? null,
      status: input.status ?? "active",
      milestones: input.milestones ?? [],
      progress: 0,
    });
    store.goals.unshift(goal);
    return created(goal);
  }

  const goal = store.goals.find((item) => item.id === id);
  if (!goal) return notFound("Ціль");

  if (method === "GET") return ok(hydrateGoal(goal));

  if (method === "PATCH") {
    const input = parseOrThrow(goalPatch, request.body);
    Object.assign(goal, input, { updated_at: nowIso(now) });
    return ok(hydrateGoal(goal));
  }

  if (method === "DELETE") {
    store.goals = store.goals.filter((item) => item.id !== id);
    return { status: 204 };
  }

  return notFound("Дія");
}

function habitsRoutes(
  method: HttpMethod,
  segments: string[],
  request: MockRequest,
  store: MockDb,
  today: string,
  now: Date,
): MockResponse {
  const query = request.query ?? new URLSearchParams();
  const id = segments[2];

  // /growth/habits/{id}/checkins/{date}
  if (id && segments[3] === "checkins" && segments[4]) {
    const habit = store.habits.find((item) => item.id === id);
    if (!habit) return notFound("Звичка");
    const date = segments[4] ?? "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return {
        status: 422,
        body: problem(422, "Помилка валідації", undefined, { date: ["Дата у форматі YYYY-MM-DD"] }),
      };
    }
    const dates = new Set(store.checkins[habit.id] ?? []);
    if (method === "PUT") {
      dates.add(date);
      store.checkins[habit.id] = [...dates].sort();
      return ok(hydrateHabit(habit, store, today));
    }
    if (method === "DELETE") {
      dates.delete(date);
      store.checkins[habit.id] = [...dates].sort();
      return ok(hydrateHabit(habit, store, today));
    }
    return notFound("Дія");
  }

  if (!id && method === "GET") {
    const scenario = request.scenario ?? "default";
    const archived = parseBooleanParam(query, "archived") ?? false;
    const goalId = query.get("goal_id");
    const habits =
      scenario === "empty"
        ? []
        : store.habits
            .filter((habit) => habit.is_archived === archived)
            .filter((habit) => (goalId ? habit.goal_id === goalId : true))
            .map((habit) => hydrateHabit(habit, store, today));
    return listResponse(paginate(habits, query));
  }

  if (!id && method === "POST") {
    const input = parseOrThrow(habitInput, request.body);
    const timestamp = nowIso(now);
    const habit: Habit = {
      id: newId(),
      workspace_id: store.workspaceId,
      visibility: input.visibility ?? "private",
      ai_access: input.ai_access ?? "none",
      created_at: timestamp,
      updated_at: timestamp,
      title: input.title,
      cadence: input.cadence,
      times_per_period: input.times_per_period ?? 1,
      goal_id: input.goal_id ?? null,
      is_archived: input.is_archived ?? false,
      current_streak: 0,
      best_streak: 0,
      checkins_last_30: [],
    };
    store.habits.unshift(habit);
    store.checkins[habit.id] = [];
    return created(hydrateHabit(habit, store, today));
  }

  const habit = store.habits.find((item) => item.id === id);
  if (!habit) return notFound("Звичка");

  if (method === "GET") return ok(hydrateHabit(habit, store, today));

  if (method === "PATCH") {
    const input = parseOrThrow(habitPatch, request.body);
    Object.assign(habit, input, { updated_at: nowIso(now) });
    return ok(hydrateHabit(habit, store, today));
  }

  if (method === "DELETE") {
    store.habits = store.habits.filter((item) => item.id !== id);
    delete store.checkins[habit.id];
    return { status: 204 };
  }

  return notFound("Дія");
}

function tasksRoutes(
  method: HttpMethod,
  segments: string[],
  request: MockRequest,
  store: MockDb,
  _today: string,
  now: Date,
): MockResponse {
  const query = request.query ?? new URLSearchParams();
  const id = segments[2];

  if (!id && method === "GET") {
    const status = parseEnumParam(query, "status", taskStatus.options);
    const due = parseDateParam(query, "due");
    const dueFrom = parseDateParam(query, "due_from");
    const dueTo = parseDateParam(query, "due_to");
    const noDue = parseBooleanParam(query, "no_due") ?? false;
    const goalId = query.get("goal_id");
    const scenario = request.scenario ?? "default";
    const tasks =
      scenario === "empty"
        ? []
        : store.tasks
            .filter((task) => (status ? task.status === status : true))
            .filter((task) => (due ? task.due_date != null && task.due_date <= due : true))
            .filter((task) => {
              if (noDue) return task.due_date == null;
              if (dueFrom && (task.due_date == null || task.due_date < dueFrom)) return false;
              if (dueTo && (task.due_date == null || task.due_date > dueTo)) return false;
              return true;
            })
            .filter((task) => (goalId ? task.goal_id === goalId : true));
    const sorted = [...tasks].sort((a, b) => {
      if (a.status === "done" && b.status !== "done") return 1;
      if (b.status === "done" && a.status !== "done") return -1;
      return a.priority - b.priority;
    });
    return listResponse(paginate(sorted, query));
  }

  if (!id && method === "POST") {
    const input = parseOrThrow(taskInput, request.body);
    const timestamp = nowIso(now);
    const task: Task = {
      id: newId(),
      workspace_id: store.workspaceId,
      visibility: input.visibility ?? "private",
      ai_access: input.ai_access ?? "allowed",
      created_at: timestamp,
      updated_at: timestamp,
      title: input.title,
      notes: input.notes ?? null,
      due_date: input.due_date ?? null,
      status: input.status ?? "todo",
      priority: input.priority ?? 3,
      goal_id: input.goal_id ?? null,
      completed_at: input.status === "done" ? timestamp : null,
    };
    store.tasks.unshift(task);
    return created(task);
  }

  const task = store.tasks.find((item) => item.id === id);
  if (!task) return notFound("Завдання");

  if (method === "GET") return ok(task);

  if (method === "PATCH") {
    const input = parseOrThrow(taskPatch, request.body);
    Object.assign(task, input, {
      updated_at: nowIso(now),
      completed_at:
        input.status === "done" ? (task.completed_at ?? nowIso(now)) : input.status ? null : task.completed_at,
    });
    return ok(task);
  }

  if (method === "DELETE") {
    store.tasks = store.tasks.filter((item) => item.id !== id);
    return { status: 204 };
  }

  return notFound("Дія");
}

/**
 * Усі 25 операцій контракту під /mock-api/v1. Чиста функція над сховищем:
 * її викликають і route handler, і тести.
 */
export function handleMockApi(request: MockRequest, store: MockDb = defaultDb): MockResponse {
  const { method, path } = request;
  const segments = path.split("/").filter(Boolean);
  const scenario = request.scenario ?? "default";
  const now = request.now ?? clockNow();
  const today = todayFor(store.me.timezone, now);

  try {
    if (scenario === "error-write" && method !== "GET") {
      return {
        status: 500,
        body: problem(
          500,
          "Демо-збій запису",
          "Увімкнено сценарій error-write: читання працює, зміни повертають помилку",
        ),
      };
    }

    if (scenario === "error") {
      return {
        status: 500,
        body: problem(500, "Демо-збій", "Увімкнено сценарій error — так виглядає справжня помилка сервера"),
      };
    }

    const [resource, second] = segments;

    if (resource === "me" && method === "GET" && !second) return ok(store.me);

    if (resource === "today" && method === "GET" && !second) {
      const date = request.query?.get("date") ?? today;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return {
          status: 422,
          body: problem(422, "Помилка валідації", undefined, { date: ["Дата у форматі YYYY-MM-DD"] }),
        };
      }
      return ok(buildToday(store, date, scenario === "empty"));
    }

    if (resource === "capture" && method === "POST" && !second) {
      return capture(store, request.body, now);
    }

    if (resource === "inbox" || resource === "integrations") {
      const answer = inboxRoutes(
        {
          method,
          segments,
          query: request.query ?? new URLSearchParams(),
          body: request.body,
          now,
          scenario,
        },
        store,
      );
      if (answer) return answer;
    }

    if (resource === "journal" && second === "summary" && method === "GET") {
      return buildJournalSummary(store, request.query ?? new URLSearchParams(), scenario);
    }

    if (resource === "journal" && second === "entries") {
      return journalRoutes(method, segments, request, store, today, now);
    }

    if (resource === "growth" && (second === "goals" || second === "habits" || second === "tasks")) {
      if (second === "goals") return goalsRoutes(method, segments, request, store, today, now);
      if (second === "habits") return habitsRoutes(method, segments, request, store, today, now);
      return tasksRoutes(method, segments, request, store, today, now);
    }

    return {
      status: 404,
      body: problem(404, "Немає такого ресурсу", `${method} ${path} не реалізовано у мок-API`),
    };
  } catch (error) {
    if (error instanceof InboxValidationFailed) {
      return {
        status: 422,
        body: problem(422, "Помилка валідації", "Перевірте поля запиту", error.errors),
      };
    }
    if (error instanceof ValidationFailed) {
      return {
        status: 422,
        body: problem(422, "Помилка валідації", "Перевірте поля запиту", error.errors),
      };
    }
    throw error;
  }
}
