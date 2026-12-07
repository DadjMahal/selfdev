import type { components } from "@/contracts/api";
import { addDays, computeStreak, recentCheckins } from "@/features/growth/lib/streak";
import { buildFixtures, MOCK_USER_ID, MOCK_WORKSPACE_ID, ulid } from "./fixtures";

type JournalEntry = components["schemas"]["JournalEntry"];
type Goal = components["schemas"]["Goal"];
type Habit = components["schemas"]["Habit"];
type Task = components["schemas"]["Task"];
type Me = components["schemas"]["Me"];

export interface MockDb {
  today: string;
  me: Me;
  workspaceId: string;
  entries: JournalEntry[];
  goals: Goal[];
  habits: Habit[];
  tasks: Task[];
  checkins: Record<string, string[]>;
  nextIdSeed: number;
}

/** Сьогоднішня дата в часовому поясі проєкту (Europe/Kyiv), формат YYYY-MM-DD. */
export function todayIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv" }).format(now);
}

export function createDb(now: Date = new Date()): MockDb {
  const today = todayIso(now);
  const fixtures = buildFixtures(today);
  return {
    today,
    me: fixtures.me,
    workspaceId: fixtures.workspaceId,
    entries: fixtures.entries,
    goals: fixtures.goals,
    habits: fixtures.habits,
    tasks: fixtures.tasks,
    checkins: fixtures.checkins,
    nextIdSeed: 9000,
  };
}

/**
 * Сховище в пам'яті процесу. Початкові дані детерміновані й відраховані від
 * поточного дня, тому демо не «застаріває». Перезапуск сервера скидає зміни.
 */
export const db: MockDb = createDb();

/** Скидання стану (тести й службові потреби). */
export function resetDb(now: Date = new Date()): void {
  const fresh = createDb(now);
  db.today = fresh.today;
  db.me = fresh.me;
  db.workspaceId = fresh.workspaceId;
  db.entries = fresh.entries;
  db.goals = fresh.goals;
  db.habits = fresh.habits;
  db.tasks = fresh.tasks;
  db.checkins = fresh.checkins;
  db.nextIdSeed = fresh.nextIdSeed;
}

export function newId(): string {
  db.nextIdSeed += 1;
  return ulid(db.nextIdSeed, db.nextIdSeed);
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** Звичка з обчисленими серіями та відмітками за 30 днів. */
export function hydrateHabit(habit: Habit, store: MockDb): Habit {
  const dates = store.checkins[habit.id] ?? [];
  const streak = computeStreak({
    checkins: dates,
    today: store.today,
    cadence: habit.cadence,
    timesPerPeriod: habit.times_per_period,
  });
  return {
    ...habit,
    current_streak: streak.current,
    best_streak: streak.best,
    checkins_last_30: recentCheckins(dates, store.today, 30),
  };
}

export function hydrateGoal(goal: Goal): Goal {
  const total = goal.milestones.length;
  const done = goal.milestones.filter((milestone) => milestone.done).length;
  return { ...goal, progress: total === 0 ? 0 : Math.round((done / total) * 100) / 100 };
}

export const workspace = {
  id: MOCK_WORKSPACE_ID,
  userId: MOCK_USER_ID,
};

export { addDays };
