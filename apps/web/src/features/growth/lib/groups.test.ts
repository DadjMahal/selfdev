import { describe, expect, it } from "vitest";
import { endOfWeek, startOfWeek } from "@/lib/dates";
import { groupTasks, moveTaskTo } from "@/features/growth/lib/groups";
import type { Task } from "@/features/growth/api";

function task(partial: Partial<Task> & Pick<Task, "id">): Task {
  return {
    workspace_id: "w",
    visibility: "private",
    ai_access: "none",
    created_at: "2026-12-01T09:00:00.000Z",
    updated_at: "2026-12-01T09:00:00.000Z",
    title: "Завдання",
    status: "todo",
    priority: 3,
    due_date: null,
    goal_id: null,
    ...partial,
  } as Task;
}

const TODAY = "2026-12-07";

describe("групи завдань (T-119)", () => {
  it("розкладає за терміном: сьогодні, тиждень, пізніше, виконано", () => {
    const groups = groupTasks(
      [
        task({ id: "1", due_date: "2026-12-05" }),
        task({ id: "2", due_date: todayPlus(0) }),
        task({ id: "3", due_date: "2026-12-12" }),
        task({ id: "4", due_date: null }),
        task({ id: "5", status: "done", due_date: "2026-12-01" }),
        task({ id: "6", due_date: "2026-12-20" }),
      ],
      TODAY,
    );
    expect(groups.today.map((item) => item.id)).toEqual(["1", "2"]);
    expect(groups.week.map((item) => item.id)).toEqual(["3"]);
    expect(groups.later.map((item) => item.id)).toEqual(["4", "6"]);
    expect(groups.done.map((item) => item.id)).toEqual(["5"]);
  });

  it("межа тижня — неділя включно", () => {
    expect(endOfWeek(TODAY)).toBe("2026-12-13");
    expect(startOfWeek(TODAY)).toBe("2026-12-07");
    const groups = groupTasks([task({ id: "a", due_date: "2026-12-13" })], TODAY);
    expect(groups.week).toHaveLength(1);
  });

  it("перенесення змінює лише дату", () => {
    const moved = moveTaskTo(task({ id: "x", due_date: "2026-12-01" }), "tomorrow", TODAY);
    expect(moved.due_date).toBe("2026-12-08");
    expect(moveTaskTo(task({ id: "y", due_date: "2026-12-01" }), "none", TODAY).due_date).toBeNull();
    expect(moveTaskTo(task({ id: "z", due_date: null }), "today", TODAY).due_date).toBe(TODAY);
  });
});

function todayPlus(days: number): string {
  const stamp = Date.parse(`${TODAY}T00:00:00Z`) + days * 86_400_000;
  return new Date(stamp).toISOString().slice(0, 10);
}
