import { describe, expect, it } from "vitest";

import { DONE_PAGE, doneSlice, dueLabel, hasMoreDone, priorityOf } from "@/features/growth/lib/tasks";

const words = { today: "сьогодні", tomorrow: "завтра", none: "без терміну" };
const format = (iso: string) => iso.slice(8, 10);

describe("рядок завдання (T-144)", () => {
  it("термін словами: сьогодні, завтра, дата, без терміну", () => {
    expect(dueLabel("2026-12-07", "2026-12-07", words, format)).toBe("сьогодні");
    expect(dueLabel("2026-12-08", "2026-12-07", words, format)).toBe("завтра");
    expect(dueLabel("2026-12-20", "2026-12-07", words, format)).toBe("20");
    expect(dueLabel("2026-12-01", "2026-12-07", words, format)).toBe("01");
    expect(dueLabel(null, "2026-12-07", words, format)).toBe("без терміну");
  });

  it("межа місяця і року в «завтра»", () => {
    expect(dueLabel("2027-01-01", "2026-12-31", words, format)).toBe("завтра");
    expect(dueLabel("2026-10-01", "2026-09-30", words, format)).toBe("завтра");
  });

  it("пріоритет обмежений 1–4, типово 3", () => {
    expect(priorityOf(1)).toBe(1);
    expect(priorityOf(4)).toBe(4);
    expect(priorityOf(7)).toBe(3);
    expect(priorityOf(null)).toBe(3);
  });

  it("«Виконано» показує порції по 20 і каже, чи є ще", () => {
    const done = Array.from({ length: 45 }, (_, index) => index);
    expect(doneSlice(done, DONE_PAGE)).toHaveLength(20);
    expect(hasMoreDone(done, DONE_PAGE)).toBe(true);
    expect(doneSlice(done, 45)).toHaveLength(45);
    expect(hasMoreDone(done, 45)).toBe(false);
    expect(hasMoreDone([], DONE_PAGE)).toBe(false);
  });
});
