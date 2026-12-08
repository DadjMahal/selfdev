import { addDays, endOfWeek, startOfWeek } from "@/lib/dates";
import type { Task } from "@/features/growth/api";

export interface TaskGroups {
  today: Task[];
  week: Task[];
  later: Task[];
  done: Task[];
}

/**
 * Розподіл завдань за групами (T-119). Чиста функція: «сьогодні» приходить ззовні,
 * тиждень триває з понеділка по неділю (D-019).
 */
export function groupTasks(tasks: Task[], today: string): TaskGroups {
  const weekEnd = endOfWeek(today);
  const groups: TaskGroups = { today: [], week: [], later: [], done: [] };

  for (const task of tasks) {
    if (task.status === "done") {
      groups.done.push(task);
      continue;
    }
    const due = task.due_date ?? null;
    if (due !== null && due <= today) {
      groups.today.push(task);
    } else if (due !== null && due <= weekEnd) {
      groups.week.push(task);
    } else {
      groups.later.push(task);
    }
  }

  const byPriority = (a: Task, b: Task) => (a.priority ?? 3) - (b.priority ?? 3);
  groups.today.sort(byPriority);
  groups.week.sort(byPriority);
  groups.later.sort(byPriority);
  groups.done.sort((a, b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? ""));
  return groups;
}

export type MoveTarget = "today" | "tomorrow" | "next-week" | "none";

/** Куди переноситься завдання при швидкому перенесенні. */
export function dueDateFor(target: MoveTarget, today: string): string | null {
  switch (target) {
    case "today":
      return today;
    case "tomorrow":
      return addDays(today, 1);
    case "next-week":
      return startOfWeek(addDays(today, 7));
    default:
      return null;
  }
}

export function moveTaskTo(task: Task, target: MoveTarget, today: string): Task {
  return { ...task, due_date: dueDateFor(target, today) };
}

/** Група, у якій опиниться завдання після перенесення (для підписів). */
export function groupOf(task: Task, today: string): keyof TaskGroups {
  if (task.status === "done") return "done";
  const due = task.due_date ?? null;
  if (due !== null && due <= today) return "today";
  if (due !== null && due <= endOfWeek(today)) return "week";
  return "later";
}
