import type { components } from "@/contracts/api";
import { addDays, todayInZone } from "@/lib/dates";
import { computeStreak, recentCheckins } from "@/features/growth/lib/streak";
import { clockNow } from "./clock";
import { buildFixtures, MOCK_USER_ID, MOCK_WORKSPACE_ID, ulid } from "./fixtures";
import { persistPath, readPersisted } from "./persist";

type JournalEntry = components["schemas"]["JournalEntry"];
type Goal = components["schemas"]["Goal"];
type Habit = components["schemas"]["Habit"];
type Task = components["schemas"]["Task"];
type Me = components["schemas"]["Me"];
type InboxItem = components["schemas"]["InboxItem"];

export interface MockDb {
  /** День, у який побудовані фікстури: далі вони не перераховуються, а «старіють». */
  launchDay: string;
  me: Me;
  workspaceId: string;
  entries: JournalEntry[];
  goals: Goal[];
  habits: Habit[];
  tasks: Task[];
  checkins: Record<string, string[]>;
  inbox: InboxItem[];
  nextIdSeed: number;
}

export function createDb(now: Date = clockNow()): MockDb {
  const launchDay = todayInZone(now, "Europe/Kyiv");
  const fixtures = buildFixtures(launchDay);
  return {
    launchDay,
    me: fixtures.me,
    workspaceId: fixtures.workspaceId,
    entries: fixtures.entries,
    goals: fixtures.goals,
    habits: fixtures.habits,
    tasks: fixtures.tasks,
    checkins: fixtures.checkins,
    inbox: fixtures.inbox,
    nextIdSeed: 9000,
  };
}

/**
 * Сховище в пам'яті процесу. Початкові дані детерміновані й відраховані від дня
 * запуску сервера, тому демо не «застаріває». Перезапуск сервера скидає зміни.
 */
export const db: MockDb = createDb();

/**
 * Перше звернення до сховища (T-200): якщо задано MOCK_PERSIST_FILE, стан
 * читається з файла один раз за процес. Без змінної лишаються демо-дані.
 */
let hydrated = false;

export function ensureDbLoaded(): void {
  if (hydrated) return;
  hydrated = true;
  const path = persistPath();
  if (!path) return;
  const saved = readPersisted(path);
  if (saved) Object.assign(db, saved);
}

/** Скидання стану (тести й службові потреби). */
export function resetDb(now: Date = clockNow()): void {
  const fresh = createDb(now);
  db.launchDay = fresh.launchDay;
  db.me = fresh.me;
  db.workspaceId = fresh.workspaceId;
  db.entries = fresh.entries;
  db.goals = fresh.goals;
  db.habits = fresh.habits;
  db.tasks = fresh.tasks;
  db.checkins = fresh.checkins;
  db.inbox = fresh.inbox;
  db.nextIdSeed = fresh.nextIdSeed;
}

export function newId(): string {
  db.nextIdSeed += 1;
  return ulid(db.nextIdSeed, db.nextIdSeed);
}

/**
 * Звичка з обчисленими серіями та відмітками за 30 днів.
 * `today` приходить із запиту, а не зі стану сховища: інакше після опівночі
 * серії рахувалися б від учора.
 */
export function hydrateHabit(habit: Habit, store: MockDb, today: string): Habit {
  const dates = store.checkins[habit.id] ?? [];
  const streak = computeStreak({
    checkins: dates,
    today,
    cadence: habit.cadence,
    timesPerPeriod: habit.times_per_period,
  });
  return {
    ...habit,
    current_streak: streak.current,
    best_streak: streak.best,
    checkins_last_30: recentCheckins(dates, today, 30),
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
