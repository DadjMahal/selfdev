/**
 * Матриця знімків: єдине джерело для e2e і для модульної перевірки покриття (T-125, T-129).
 * Живе в e2e/, бо містить підписи екранів українською (поза словником інтерфейсу).
 * PENDING — екрани, яких ще немає; кожен прив'язаний до номера завдання.
 */
export const F1_SCREENS: { route: string; slug: string; title: RegExp }[] = [
  { route: "/today", slug: "today", title: /Сьогодні/ },
  { route: "/journal", slug: "journal", title: /Щоденник/ },
  { route: "/journal/new", slug: "journal-new", title: /Новий запис/ },
  { route: "/journal/summary", slug: "journal-summary", title: /Підсумки/ },
  { route: "/growth", slug: "growth", title: /Розвиток/ },
  { route: "/growth/habits", slug: "growth-habits", title: /Звички/ },
  { route: "/growth/tasks", slug: "growth-tasks", title: /Завдання/ },
  { route: "/growth/review", slug: "growth-review", title: /Тижневий огляд/ },
];

export const PENDING: { route: string; task: string }[] = [
  { route: "/journal/new", task: "T-114" },
  { route: "/journal/summary", task: "T-115" },
  { route: "/growth", task: "T-116" },
  { route: "/growth/habits", task: "T-118" },
  { route: "/growth/tasks", task: "T-119" },
  { route: "/growth/review", task: "T-120" },
];

export const PENDING_ROUTES: Set<string> = new Set(PENDING.map((item) => item.route));

export const STATE_SCREENS: { route: string; slug: string; state: "empty" | "error" }[] = [
  { route: "/today", slug: "today", state: "empty" },
  { route: "/journal", slug: "journal", state: "empty" },
  { route: "/journal", slug: "journal", state: "error" },
  { route: "/growth", slug: "growth", state: "empty" },
  { route: "/growth/habits", slug: "growth-habits", state: "empty" },
  { route: "/growth/tasks", slug: "growth-tasks", state: "error" },
];

