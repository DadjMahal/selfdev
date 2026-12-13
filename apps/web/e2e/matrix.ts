/**
 * Матриця знімків: єдине джерело для e2e і для модульної перевірки покриття (T-125, T-129).
 * Живе в e2e/, бо містить підписи екранів українською (поза словником інтерфейсу).
 * PENDING — екрани, яких ще немає; кожен прив'язаний до номера завдання.
 */
export const F1_SCREENS: { route: string; slug: string; title: RegExp }[] = [
  { route: "/today", slug: "today", title: /Сьогодні/ },
  { route: "/journal", slug: "journal", title: /Щоденник/ },
  { route: "/journal/new", slug: "journal-new", title: /Щоденник|Новий запис/ },
  { route: "/journal/summary", slug: "journal-summary", title: /Підсумки/ },
  { route: "/growth", slug: "growth", title: /Розвиток/ },
  { route: "/growth/habits", slug: "growth-habits", title: /Звички/ },
  { route: "/growth/tasks", slug: "growth-tasks", title: /Завдання/ },
  { route: "/growth/review", slug: "growth-review", title: /Тижневий огляд/ },
  { route: "/inbox", slug: "inbox", title: /Усе, що ти записала/ },
];

export const PENDING: { route: string; task: string }[] = [
];

export const PENDING_ROUTES: Set<string> = new Set(PENDING.map((item) => item.route));

/* error-write — читання працює, а зміни повертають помилку (сценарій мок-API). */
export const STATE_SCREENS: { route: string; slug: string; state: "empty" | "error" | "error-write" }[] = [
  { route: "/inbox", slug: "inbox", state: "empty" },
  { route: "/inbox", slug: "inbox", state: "error" },
  { route: "/today", slug: "today", state: "empty" },
  { route: "/journal", slug: "journal", state: "empty" },
  { route: "/journal", slug: "journal", state: "error" },
  { route: "/journal/summary", slug: "journal-summary", state: "empty" },
  { route: "/journal/summary", slug: "journal-summary", state: "error" },
  { route: "/journal/new", slug: "journal-new", state: "empty" },
  { route: "/journal/new", slug: "journal-new", state: "error" },
  { route: "/growth/review", slug: "growth-review", state: "empty" },
  { route: "/growth/review", slug: "growth-review", state: "error" },
  { route: "/growth", slug: "growth", state: "empty" },
  { route: "/growth", slug: "growth", state: "error" },
  { route: "/growth", slug: "growth", state: "error-write" },
  { route: "/growth/habits", slug: "growth-habits", state: "empty" },
  { route: "/growth/habits", slug: "growth-habits", state: "error" },
  { route: "/growth/habits", slug: "growth-habits", state: "error-write" },
  { route: "/growth/tasks", slug: "growth-tasks", state: "empty" },
  { route: "/growth/tasks", slug: "growth-tasks", state: "error" },
  { route: "/growth/tasks", slug: "growth-tasks", state: "error-write" },
];

