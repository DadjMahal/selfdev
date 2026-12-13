import { beforeEach, describe, expect, it } from "vitest";
import { handleMockApi, type MockResponse } from "@/mocks/handlers";
import { db, resetDb } from "@/mocks/db";

const TODAY = new Date("2026-12-07T09:00:00.000Z");

function call(
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE",
  path: string,
  options: {
    query?: Record<string, string>;
    body?: unknown;
    scenario?: "default" | "empty" | "error" | "error-write" | "slow";
    now?: Date;
  } = {},
): MockResponse {
  const query = new URLSearchParams(options.query ?? {});
  return handleMockApi(
    {
      method,
      path,
      query,
      body: options.body,
      scenario: options.scenario,
      now: options.now ?? TODAY,
    },
    db,
  );
}

function data<T>(response: MockResponse): T {
  return (response.body as { data: T }).data;
}

beforeEach(() => {
  resetDb(TODAY);
});

describe("GET /me", () => {
  it("віддає профіль із простором", () => {
    const response = call("GET", "/me");
    expect(response.status).toBe(200);
    const me = data<{ name: string; workspace: { role: string } }>(response);
    expect(me.name).toBeTruthy();
    expect(me.workspace.role).toBe("owner");
  });
});

describe("GET /today", () => {
  it("повертає зведення дня з рекомендаціями, що мають пояснення й посилання", () => {
    const response = call("GET", "/today");
    expect(response.status).toBe(200);
    const summary = data<{
      date: string;
      tasks: unknown[];
      habits: unknown[];
      recommendations: { reason: string; refs: { id: string }[] }[];
    }>(response);
    expect(summary.date).toBe("2026-12-07");
    expect(summary.tasks.length).toBeGreaterThan(0);
    expect(summary.habits.length).toBe(8);
    expect(summary.recommendations.every((item) => item.reason.length > 0)).toBe(true);
    expect(summary.recommendations.every((item) => item.refs.length > 0)).toBe(true);
  });

  it("відхиляє некоректну дату", () => {
    const response = call("GET", "/today", { query: { date: "07.12.2026" } });
    expect(response.status).toBe(422);
    const problem = response.body as { status: number; errors: Record<string, string[]> };
    expect(problem.status).toBe(422);
    expect(problem.errors.date).toBeTruthy();
  });
});

describe("журнал", () => {
  it("список віддає 25 записів і курсор на продовження", () => {
    const response = call("GET", "/journal/entries");
    const page = response.body as { data: { id: string }[]; meta: { next_cursor: string | null; total: number } };
    expect(response.status).toBe(200);
    expect(page.data).toHaveLength(25);
    expect(page.meta.total).toBe(42);
    expect(page.meta.next_cursor).toBe(page.data.at(-1)?.id ?? null);
  });

  it("курсор віддає решту без повторів", () => {
    const first = call("GET", "/journal/entries").body as { data: { id: string }[]; meta: { next_cursor: string } };
    const second = call("GET", "/journal/entries", { query: { cursor: first.meta.next_cursor } }).body as {
      data: { id: string }[];
      meta: { next_cursor: string | null };
    };
    expect(second.data).toHaveLength(17);
    expect(second.meta.next_cursor).toBeNull();
    expect(second.data.some((entry) => entry.id === first.data[0]?.id)).toBe(false);
  });

  it("фільтрує за тегом і текстом", () => {
    const byTag = call("GET", "/journal/entries", { query: { tag: "тиша" } }).body as { data: { tags: string[] }[] };
    expect(byTag.data.length).toBeGreaterThan(0);
    expect(byTag.data.every((entry) => entry.tags.includes("тиша"))).toBe(true);

    const byText = call("GET", "/journal/entries", { query: { q: "тиша" } }).body as { data: unknown[] };
    expect(byText.data.length).toBeGreaterThan(0);
  });

  it("створює запис і рахує слова", () => {
    const response = call("POST", "/journal/entries", {
      body: { body_md: "Три слова тут", entry_date: "2026-12-07", kind: "reflection" },
    });
    expect(response.status).toBe(201);
    const entry = data<{ word_count: number; kind: string; visibility: string; ai_access: string }>(response);
    expect(entry.word_count).toBe(3);
    expect(entry.kind).toBe("reflection");
    expect(entry.visibility).toBe("private");
    expect(entry.ai_access).toBe("none");
  });

  it("не створює запис без тексту і віддає problem details", () => {
    const response = call("POST", "/journal/entries", { body: { entry_date: "2026-12-07" } });
    expect(response.status).toBe(422);
    const problem = response.body as { title: string; status: number; errors: Record<string, string[]> };
    expect(problem.title).toContain("валідації");
    expect(problem.status).toBe(422);
    expect(problem.errors.body_md).toBeTruthy();
  });

  it("оновлює й видаляє запис", () => {
    const created = data<{ id: string }>(
      call("POST", "/journal/entries", { body: { body_md: "Чернетка", entry_date: "2026-12-07" } }),
    );
    const patched = call("PATCH", `/journal/entries/${created.id}`, { body: { body_md: "Оновлено текст" } });
    expect(patched.status).toBe(200);
    expect(data<{ body_md: string }>(patched).body_md).toBe("Оновлено текст");

    expect(call("DELETE", `/journal/entries/${created.id}`).status).toBe(204);
    expect(call("GET", `/journal/entries/${created.id}`).status).toBe(404);
  });

  it("віддає 404 на невідомий запис", () => {
    const response = call("GET", "/journal/entries/01JUNKNOWN0000000000000000");
    expect(response.status).toBe(404);
    expect((response.body as { title: string }).title).toBe("Не знайдено");
  });
});

describe("цілі", () => {
  it("список містить шість цілей із контрольними точками та прогресом", () => {
    const page = call("GET", "/growth/goals").body as {
      data: { milestones: unknown[]; progress: number }[];
      meta: { total: number };
    };
    expect(page.meta.total).toBe(6);
    expect(page.data.every((goal) => Array.isArray(goal.milestones))).toBe(true);
    expect(page.data.every((goal) => goal.progress >= 0 && goal.progress <= 1)).toBe(true);
  });

  it("фільтрує за статусом", () => {
    const page = call("GET", "/growth/goals", { query: { status: "paused" } }).body as {
      data: { status: string }[];
    };
    expect(page.data.every((goal) => goal.status === "paused")).toBe(true);
  });

  it("створює, оновлює та видаляє ціль", () => {
    const created = call("POST", "/growth/goals", {
      body: { title: "Нова ціль", horizon: "short", milestones: [{ id: "m1", title: "Крок", done: false }] },
    });
    expect(created.status).toBe(201);
    const goal = data<{ id: string; progress: number }>(created);
    expect(goal.progress).toBe(0);

    const patched = call("PATCH", `/growth/goals/${goal.id}`, { body: { status: "achieved" } });
    expect(data<{ status: string }>(patched).status).toBe("achieved");

    expect(call("DELETE", `/growth/goals/${goal.id}`).status).toBe(204);
    expect(call("GET", `/growth/goals/${goal.id}`).status).toBe(404);
  });

  it("відхиляє ціль без назви", () => {
    expect(call("POST", "/growth/goals", { body: { horizon: "long" } }).status).toBe(422);
  });
});

describe("звички", () => {
  it("список містить вісім звичок із серіями та відмітками за 30 днів", () => {
    const page = call("GET", "/growth/habits").body as {
      data: { current_streak: number; best_streak: number; checkins_last_30: string[] }[];
      meta: { total: number };
    };
    expect(page.meta.total).toBe(8);
    expect(page.data.every((habit) => habit.current_streak >= 0)).toBe(true);
    expect(page.data.every((habit) => habit.best_streak >= habit.current_streak)).toBe(true);
    expect(page.data.every((habit) => Array.isArray(habit.checkins_last_30))).toBe(true);
  });

  it("відмітка і зняття відмітки змінюють серію", () => {
    const page = call("GET", "/growth/habits").body as { data: { id: string; current_streak: number }[] };
    const habit = page.data[0];
    expect(habit).toBeTruthy();
    const checked = call("PUT", `/growth/habits/${habit!.id}/checkins/2026-12-07`);
    expect(checked.status).toBe(200);
    const afterCheck = data<{ checkins_last_30: string[]; current_streak: number }>(checked);
    expect(afterCheck.checkins_last_30).toContain("2026-12-07");
    expect(afterCheck.current_streak).toBeGreaterThanOrEqual(1);

    const unchecked = call("DELETE", `/growth/habits/${habit!.id}/checkins/2026-12-07`);
    expect(data<{ checkins_last_30: string[] }>(unchecked).checkins_last_30).not.toContain("2026-12-07");
  });

  it("відхиляє некоректну дату відмітки й невідому звичку", () => {
    const page = call("GET", "/growth/habits").body as { data: { id: string }[] };
    expect(call("PUT", `/growth/habits/${page.data[0]!.id}/checkins/07-12-2026`).status).toBe(422);
    expect(call("PUT", "/growth/habits/01JUNKNOWN0000000000000000/checkins/2026-12-07").status).toBe(404);
  });

  it("створює, оновлює та видаляє звичку", () => {
    const created = call("POST", "/growth/habits", { body: { title: "Нова практика", cadence: "weekly" } });
    expect(created.status).toBe(201);
    const habit = data<{ id: string; times_per_period: number }>(created);
    expect(habit.times_per_period).toBe(1);

    const patched = call("PATCH", `/growth/habits/${habit.id}`, { body: { title: "Перейменована" } });
    expect(data<{ title: string }>(patched).title).toBe("Перейменована");

    expect(call("DELETE", `/growth/habits/${habit.id}`).status).toBe(204);
  });

  it("відхиляє некоректний ритм", () => {
    expect(call("POST", "/growth/habits", { body: { title: "Х", cadence: "monthly" } }).status).toBe(422);
  });
});

describe("завдання", () => {
  it("список містить 25 завдань, незавершені вище", () => {
    const page = call("GET", "/growth/tasks").body as {
      data: { status: string }[];
      meta: { total: number };
    };
    expect(page.meta.total).toBe(25);
    expect(page.data[0]?.status).not.toBe("done");
  });

  it("фільтрує за статусом і датою", () => {
    const done = call("GET", "/growth/tasks", { query: { status: "done" } }).body as { data: { status: string }[] };
    expect(done.data.every((task) => task.status === "done")).toBe(true);

    const due = call("GET", "/growth/tasks", { query: { due: "2026-12-07" } }).body as {
      data: { due_date: string | null }[];
    };
    expect(due.data.every((task) => task.due_date !== null && task.due_date <= "2026-12-07")).toBe(true);
  });

  it("створює, оновлює та видаляє завдання", () => {
    const created = call("POST", "/growth/tasks", { body: { title: "Нове завдання", priority: 1 } });
    expect(created.status).toBe(201);
    const task = data<{ id: string; status: string }>(created);
    expect(task.status).toBe("todo");

    const patched = call("PATCH", `/growth/tasks/${task.id}`, { body: { status: "done" } });
    expect(data<{ status: string; completed_at: string | null }>(patched).completed_at).not.toBeNull();

    expect(call("DELETE", `/growth/tasks/${task.id}`).status).toBe(204);
    expect(call("GET", `/growth/tasks/${task.id}`).status).toBe(404);
  });

  it("відхиляє пріоритет поза межами", () => {
    expect(call("POST", "/growth/tasks", { body: { title: "Х", priority: 9 } }).status).toBe(422);
  });
});

describe("швидке захоплення", () => {
  it("створює завдання з тексту", () => {
    const response = call("POST", "/capture", { body: { kind: "task", text: "Подзвонити" } });
    expect(response.status).toBe(201);
    const ref = data<{ type: string; route: string }>(response);
    expect(ref.type).toBe("task");
    expect(ref.route).toBe("/growth");
  });

  it("створює ідею як запис щоденника", () => {
    const response = call("POST", "/capture", { body: { kind: "idea", text: "Ідея для есею" } });
    expect(response.status).toBe(201);
    expect(data<{ type: string }>(response).type).toBe("journal_entry");
  });

  it("відхиляє порожній текст", () => {
    expect(call("POST", "/capture", { body: { kind: "note", text: "" } }).status).toBe(422);
  });
});


describe("«Вхідні» (T-321)", () => {
  it("GET /inbox?status=open віддає лише нерозібране", () => {
    const response = call("GET", "/inbox", { query: { status: "open" } });
    expect(response.status).toBe(200);
    const items = (response.body as { data: { status: string }[]; meta: { total: number } }).data;
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((item) => ["new", "needs_decision", "failed"].includes(item.status))).toBe(true);
  });

  it("GET /inbox?status=done віддає розібране", () => {
    const items = (call("GET", "/inbox", { query: { status: "done" } }).body as { data: { status: string }[] }).data;
    expect(items.every((item) => ["done", "archived", "undone"].includes(item.status))).toBe(true);
  });

  it("фільтр за kind працює", () => {
    const items = (call("GET", "/inbox", { query: { status: "all", kind: "task" } }).body as { data: { kind: string }[] }).data;
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((item) => item.kind === "task")).toBe(true);
  });

  it("POST /inbox без hint лишає запис чекати", () => {
    const response = call("POST", "/inbox", { body: { text: "Подумати про відпустку" } });
    expect(response.status).toBe(201);
    const item = data<{ status: string; kind: string | null; text: string }>(response);
    expect(item.status).toBe("new");
    expect(item.kind).toBeNull();
    expect(item.text).toBe("Подумати про відпустку");
  });

  it("POST /inbox з hint=task створює завдання із датою", () => {
    const response = call("POST", "/inbox", {
      body: { text: "Подзвонити Олені", hint: "task", due_date: "2026-12-08" },
    });
    expect(response.status).toBe(201);
    const item = data<{ status: string; kind: string; result_url: string; result: { id: string } | null }>(response);
    expect(item.status).toBe("done");
    expect(item.kind).toBe("task");
    expect(item.result_url).toBe("/growth/tasks");
    expect(db.tasks.some((task) => task.id === item.result?.id)).toBe(true);
  });

  it("POST /inbox з hint=journal створює запис щоденника", () => {
    const response = call("POST", "/inbox", { body: { text: "Вдячна за тишу", hint: "journal" } });
    const item = data<{ kind: string; result: { id: string } | null }>(response);
    expect(item.kind).toBe("journal");
    expect(db.entries.some((entry) => entry.id === item.result?.id)).toBe(true);
  });

  it("POST /inbox з hint=idea створює ідею", () => {
    const item = data<{ kind: string; result: { id: string } | null }>(
      call("POST", "/inbox", { body: { text: "Ідея для есею", hint: "idea" } }),
    );
    expect(item.kind).toBe("idea");
    expect(db.entries.find((entry) => entry.id === item.result?.id)?.kind).toBe("idea");
  });

  it("POST /inbox відхиляє порожній текст і час без дати", () => {
    expect(call("POST", "/inbox", { body: { text: "" } }).status).toBe(422);
    expect(call("POST", "/inbox", { body: { text: "Щось", due_time: "10:00" } }).status).toBe(422);
  });

  it("resolve: нерозібране стає завданням", () => {
    const open = (call("GET", "/inbox", { query: { status: "open" } }).body as { data: { id: string; result_url: string | null }[] }).data;
    const target = open.find((item) => item.result_url === null);
    const response = call("POST", `/inbox/${target?.id}/resolve`, { body: { action: "task" } });
    expect(response.status).toBe(200);
    expect(data<{ status: string; kind: string }>(response).kind).toBe("task");
  });

  it("resolve: archive прибирає без дії", () => {
    const open = (call("GET", "/inbox", { query: { status: "open" } }).body as { data: { id: string }[] }).data;
    const response = call("POST", `/inbox/${open[0]?.id}/resolve`, { body: { action: "archive" } });
    expect(data<{ status: string }>(response).status).toBe("archived");
  });

  it("resolve: виконане повертає 422", () => {
    const done = (call("GET", "/inbox", { query: { status: "done" } }).body as { data: { id: string }[] }).data;
    const target = done.find((item) => item.id) as { id: string };
    expect(call("POST", `/inbox/${target.id}/resolve`, { body: { action: "task" } }).status).toBe(422);
  });

  it("undo: створений обʼєкт зникає, статус undone", () => {
    const created = data<{ id: string }>(call("POST", "/inbox", { body: { text: "Прибрати стіл", hint: "task" } }));
    const tasksBefore = db.tasks.length;
    const response = call("POST", `/inbox/${created.id}/undo`);
    expect(response.status).toBe(200);
    expect(data<{ status: string }>(response).status).toBe("undone");
    expect(db.tasks.length).toBe(tasksBefore - 1);
  });

  it("undo: для нерозібраного 422", () => {
    const open = (call("GET", "/inbox", { query: { status: "open" } }).body as { data: { id: string }[] }).data;
    expect(call("POST", `/inbox/${open[0]?.id}/undo`).status).toBe(422);
  });

  it("delete прибирає запис із журналу", () => {
    const created = data<{ id: string }>(call("POST", "/inbox", { body: { text: "Тимчасове" } }));
    expect(call("DELETE", `/inbox/${created.id}`).status).toBe(204);
    expect(db.inbox.some((item) => item.id === created.id)).toBe(false);
  });

  it("GET /integrations віддає чотири підключення без токенів", () => {
    const items = (call("GET", "/integrations").body as { data: { id: string; configured: boolean }[] }).data;
    expect(items.map((item) => item.id)).toEqual(["telegram", "todoist", "llm", "stt"]);
    expect(items.every((item) => item.configured === false)).toBe(true);
  });

  it("сценарій empty віддає порожні «Вхідні»", () => {
    const body = call("GET", "/inbox", { scenario: "empty" }).body as { data: unknown[] };
    expect(body.data).toHaveLength(0);
  });
});

describe("сценарії", () => {
  it("empty віддає порожні списки", () => {
    expect((call("GET", "/journal/entries", { scenario: "empty" }).body as { data: unknown[] }).data).toHaveLength(0);
    expect((call("GET", "/growth/goals", { scenario: "empty" }).body as { data: unknown[] }).data).toHaveLength(0);
  });

  it("error віддає problem details зі статусом 500", () => {
    const response = call("GET", "/me", { scenario: "error" });
    expect(response.status).toBe(500);
    expect((response.body as { status: number }).status).toBe(500);
  });
});

describe("невідомий ресурс", () => {
  it("віддає 404 з описом", () => {
    const response = call("GET", "/nope");
    expect(response.status).toBe(404);
    expect((response.body as { title: string }).title).toContain("Немає такого ресурсу");
  });
});

describe("контракт v0.2", () => {
  it("профіль має часовий пояс проєкту", () => {
    const me = data<{ timezone: string }>(call("GET", "/me"));
    expect(me.timezone).toBe("Europe/Kyiv");
  });

  it("зведення дня містить порожній намір, поки його не створили", () => {
    const summary = data<{ intention: unknown }>(call("GET", "/today"));
    expect(summary.intention).toBeNull();
  });
});

describe("фільтри журналу v0.2", () => {
  it("фільтрує за кількома видами через кому", () => {
    const response = call("GET", "/journal/entries", { query: { kind: "idea,dream", limit: "100" } });
    expect(response.status).toBe(200);
    const entries = data<{ kind: string }[]>(response);
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.every((entry) => entry.kind === "idea" || entry.kind === "dream")).toBe(true);
  });

  it("фільтрує за настроєм", () => {
    const response = call("GET", "/journal/entries", { query: { mood: "3", limit: "100" } });
    const entries = data<{ mood: number | null }[]>(response);
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.every((entry) => entry.mood === 3)).toBe(true);
  });

  it("поєднує вид і настрій", () => {
    const response = call("GET", "/journal/entries", { query: { kind: "note", mood: "3", limit: "100" } });
    const entries = data<{ kind: string; mood: number | null }[]>(response);
    expect(entries.every((entry) => entry.kind === "note" && entry.mood === 3)).toBe(true);
  });

  it("відхиляє невідоме значення переліку", () => {
    const response = call("GET", "/journal/entries", { query: { kind: "bogus" } });
    expect(response.status).toBe(422);
    const problem = response.body as { errors: Record<string, string[]> };
    expect(problem.errors.kind).toBeTruthy();
  });
});

describe("підсумки журналу", () => {
  const from = "2026-09-01";
  const to = "2026-12-07";

  it("рахує записи, слова, дні, теги, види й середній настрій", () => {
    const response = call("GET", "/journal/summary", { query: { from, to } });
    expect(response.status).toBe(200);
    const summary = data<{
      from: string;
      to: string;
      entries_count: number;
      words_count: number;
      days_with_entries: { date: string; count: number }[];
      mood_by_day: { date: string; mood: number }[];
      mood_avg: number | null;
      top_tags: { tag: string; count: number }[];
      kinds: { kind: string; count: number }[];
      ai_visible_count: number;
    }>(response);
    expect(summary.from).toBe(from);
    expect(summary.to).toBe(to);
    expect(summary.entries_count).toBeGreaterThan(0);
    expect(summary.words_count).toBeGreaterThan(0);
    expect(summary.days_with_entries.length).toBeGreaterThan(0);
    expect(summary.entries_count).toBe(
      summary.days_with_entries.reduce((sum, day) => sum + day.count, 0),
    );
    expect(summary.mood_avg === null || (summary.mood_avg >= 1 && summary.mood_avg <= 5)).toBe(true);
    expect(summary.top_tags.length).toBeGreaterThan(0);
    expect(summary.kinds.length).toBeGreaterThan(0);
    expect(summary.ai_visible_count).toBeGreaterThanOrEqual(0);
  });

  it("вимагає обидва параметри", () => {
    expect(call("GET", "/journal/summary", { query: { from } }).status).toBe(422);
    expect(call("GET", "/journal/summary", { query: { to } }).status).toBe(422);
  });

  it("відхиляє перевернутий період і період довший за 366 днів", () => {
    const reversed = call("GET", "/journal/summary", { query: { from: to, to: from } });
    expect(reversed.status).toBe(422);
    const tooLong = call("GET", "/journal/summary", { query: { from: "2025-01-01", to: "2026-12-07" } });
    expect(tooLong.status).toBe(422);
    const exact = call("GET", "/journal/summary", { query: { from: "2026-01-01", to: "2027-01-01" } });
    expect(exact.status).toBe(200);
    const overByOne = call("GET", "/journal/summary", { query: { from: "2026-01-01", to: "2027-01-02" } });
    expect(overByOne.status).toBe(422);
  });

  it("порожній період дає нулі й null", () => {
    const response = call("GET", "/journal/summary", { query: { from: "2020-01-01", to: "2020-01-31" } });
    const summary = data<{ entries_count: number; mood_avg: number | null; top_tags: unknown[] }>(response);
    expect(summary.entries_count).toBe(0);
    expect(summary.mood_avg).toBeNull();
    expect(summary.top_tags).toEqual([]);
  });
});

describe("намір дня", () => {
  const intention = { kind: "intention", body_md: "Спокій і фокус", entry_date: "2026-12-07" };

  it("створюється один раз на дату й одразу видно у зведенні дня", () => {
    const created = call("POST", "/journal/entries", { body: intention });
    expect(created.status).toBe(201);
    const summary = data<{ intention: { body_md: string } | null }>(call("GET", "/today"));
    expect(summary.intention?.body_md).toBe("Спокій і фокус");
  });

  it("другий намір на ту саму дату відхиляється помилкою поля entry_date", () => {
    expect(call("POST", "/journal/entries", { body: intention }).status).toBe(201);
    const second = call("POST", "/journal/entries", { body: intention });
    expect(second.status).toBe(422);
    const problem = second.body as { errors: Record<string, string[]> };
    expect(problem.errors.entry_date).toBeTruthy();
  });

  it("зміна виду на intention на зайняту дату відхиляється", () => {
    expect(call("POST", "/journal/entries", { body: intention }).status).toBe(201);
    const note = data<{ id: string }>(
      call("POST", "/journal/entries", { body: { body_md: "Нотатка", entry_date: "2026-12-07" } }),
    );
    const patch = call("PATCH", `/journal/entries/${note.id}`, { body: { kind: "intention" } });
    expect(patch.status).toBe(422);
  });

  it("намір на іншу дату дозволений", () => {
    expect(call("POST", "/journal/entries", { body: intention }).status).toBe(201);
    const other = call("POST", "/journal/entries", {
      body: { ...intention, entry_date: "2026-12-06" },
    });
    expect(other.status).toBe(201);
  });
});

describe("фільтри завдань v0.2", () => {
  it("due_from і due_to включні", () => {
    const response = call("GET", "/growth/tasks", {
      query: { due_from: "2026-12-07", due_to: "2026-12-07", limit: "100" },
    });
    const tasks = data<{ due_date: string | null }[]>(response);
    expect(tasks.length).toBeGreaterThan(0);
    expect(tasks.every((task) => task.due_date === "2026-12-07")).toBe(true);
  });

  it("no_due віддає лише завдання без терміну", () => {
    const response = call("GET", "/growth/tasks", { query: { no_due: "true", limit: "100" } });
    const tasks = data<{ due_date: string | null }[]>(response);
    expect(tasks.length).toBeGreaterThan(0);
    expect(tasks.every((task) => task.due_date === null)).toBe(true);
  });

  it("goal_id звужує до завдань цілі", () => {
    const goals = data<{ id: string }[]>(call("GET", "/growth/goals", { query: { limit: "100" } }));
    const goalId = goals[0]?.id;
    expect(goalId).toBeTruthy();
    const response = call("GET", "/growth/tasks", { query: { goal_id: goalId ?? "", limit: "100" } });
    const tasks = data<{ goal_id: string | null }[]>(response);
    expect(tasks.every((task) => task.goal_id === goalId)).toBe(true);
  });

  it("відхиляє невідомий статус і некоректні booleans", () => {
    expect(call("GET", "/growth/tasks", { query: { status: "bogus" } }).status).toBe(422);
    expect(call("GET", "/growth/tasks", { query: { no_due: "maybe" } }).status).toBe(422);
  });
});

describe("фільтри звичок v0.2", () => {
  it("типово ховає архівовані", () => {
    const habits = data<{ is_archived: boolean }[]>(call("GET", "/growth/habits", { query: { limit: "100" } }));
    expect(habits.every((habit) => !habit.is_archived)).toBe(true);
  });

  it("archived=true віддає лише архів", () => {
    const all = data<{ id: string; is_archived: boolean }[]>(
      call("GET", "/growth/habits", { query: { limit: "100" } }),
    );
    const target = all[0];
    expect(target).toBeTruthy();
    call("PATCH", `/growth/habits/${target?.id}`, { body: { is_archived: true } });
    const archived = data<{ is_archived: boolean }[]>(
      call("GET", "/growth/habits", { query: { archived: "true", limit: "100" } }),
    );
    expect(archived.length).toBe(1);
    expect(archived[0]?.is_archived).toBe(true);
  });

  it("goal_id звужує до звичок цілі", () => {
    const goals = data<{ id: string }[]>(call("GET", "/growth/goals", { query: { limit: "100" } }));
    const goalId = goals[0]?.id ?? "";
    const habits = data<{ goal_id: string | null }[]>(
      call("GET", "/growth/habits", { query: { goal_id: goalId, limit: "100" } }),
    );
    expect(habits.every((habit) => habit.goal_id === goalId)).toBe(true);
  });
});

describe("фільтри цілей v0.2", () => {
  it("horizon звужує до довгих або коротких", () => {
    for (const horizon of ["long", "short"]) {
      const goals = data<{ horizon: string }[]>(
        call("GET", "/growth/goals", { query: { horizon, limit: "100" } }),
      );
      expect(goals.every((goal) => goal.horizon === horizon)).toBe(true);
    }
  });

  it("відхиляє невідомий горизонт", () => {
    expect(call("GET", "/growth/goals", { query: { horizon: "eternal" } }).status).toBe(422);
  });
});

describe("час у моках (R-03)", () => {
  it("перехід через опівніч змінює дату у зведенні дня", () => {
    const lateEvening = call("GET", "/today", { now: new Date("2026-12-07T21:59:00Z") });
    const afterMidnight = call("GET", "/today", { now: new Date("2026-12-07T22:01:00Z") });
    expect(data<{ date: string }>(lateEvening).date).toBe("2026-12-07");
    expect(data<{ date: string }>(afterMidnight).date).toBe("2026-12-08");
  });

  it("дата рахується в поясі Києва, а не UTC", () => {
    const response = call("GET", "/today", { now: new Date("2026-12-07T22:30:00Z") });
    expect(data<{ date: string }>(response).date).toBe("2026-12-08");
  });

  it("відмітка вчора не переноситься на сьогодні, а серія тримається", () => {
    const created = data<{ id: string }>(
      call("POST", "/growth/habits", {
        body: { title: "Ранкова тиша", cadence: "daily" },
        now: new Date("2026-12-06T09:00:00Z"),
      }),
    );
    const habitId = created.id;

    call("PUT", `/growth/habits/${habitId}/checkins/2026-12-06`, {
      now: new Date("2026-12-06T09:00:00Z"),
    });

    const morning = data<{ habits: { id: string; checkins_last_30: string[]; current_streak: number }[] }>(
      call("GET", "/today", { now: new Date("2026-12-07T06:00:00Z") }),
    );
    const todayHabit = morning.habits.find((item) => item.id === habitId);
    expect(todayHabit?.checkins_last_30).toContain("2026-12-06");
    expect(todayHabit?.checkins_last_30).not.toContain("2026-12-07");
    expect(todayHabit?.current_streak ?? 0).toBeGreaterThanOrEqual(1);

    const nextDay = data<{ habits: { id: string; checkins_last_30: string[] }[] }>(
      call("GET", "/today", { now: new Date("2026-12-08T06:00:00Z") }),
    );
    expect(nextDay.habits.find((item) => item.id === habitId)?.checkins_last_30).toContain("2026-12-06");
  });

  it("фікстури не перераховуються при зміні дати запиту", () => {
    const before = data<{ entry_date: string }[]>(
      call("GET", "/journal/entries", { query: { limit: "5" }, now: new Date("2026-12-07T09:00:00Z") }),
    );
    const later = data<{ entry_date: string }[]>(
      call("GET", "/journal/entries", { query: { limit: "5" }, now: new Date("2026-12-20T09:00:00Z") }),
    );
    expect(later.map((entry) => entry.entry_date)).toEqual(before.map((entry) => entry.entry_date));
  });
});

describe("сценарій error-write (T-109)", () => {
  it("читання працює, а зміни повертають 500", () => {
    const list = call("GET", "/journal/entries", { scenario: "error-write" });
    expect(list.status).toBe(200);

    const create = call("POST", "/journal/entries", {
      scenario: "error-write",
      body: { body_md: "Текст, який не має загубитися", entry_date: "2026-12-07" },
    });
    expect(create.status).toBe(500);
    const problem = create.body as { title: string };
    expect(problem.title).toBeTruthy();
  });

  it("після вимкнення сценарію запис створюється", () => {
    const create = call("POST", "/journal/entries", {
      body: { body_md: "Текст", entry_date: "2026-12-07" },
    });
    expect(create.status).toBe(201);
  });
});
