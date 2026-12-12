import { describe, expect, it } from "vitest";

import {
  MAX_PAST_WEEKS,
  canCheck,
  currentWeekStart,
  gridToday,
  rhythmLabel,
  shiftWeek,
  weekCells,
  weekParamStart,
  weeksAgo,
} from "@/features/growth/lib/week";
import { todayInZone } from "@/lib/dates";

const words = { daily: "щодня", perWeek: "на тиждень", times: ["раз", "рази", "разів"] as const };

describe("тижнева сітка звичок (T-142, T-202)", () => {
  it("сітка завжди пн–нд, навіть якщо сьогодні неділя", () => {
    const sunday = weekCells("2026-12-07", "2026-12-13");
    expect(sunday.map((cell) => cell.date)).toEqual([
      "2026-12-07",
      "2026-12-08",
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
      "2026-12-13",
    ]);
    expect(sunday[0]?.weekday).toBe(1);
    expect(sunday[6]?.weekday).toBe(7);
  });

  it("тиждень для довільного понеділка: 1 січня 2027 починає тиждень у грудні", () => {
    const start = currentWeekStart("2027-01-01");
    expect(start).toBe("2026-12-28");
    const cells = weekCells(start, "2027-01-01");
    expect(cells[0]?.date).toBe("2026-12-28");
    expect(cells[6]?.date).toBe("2027-01-03");
    expect(cells[0]?.isFuture).toBe(false);
    expect(cells[6]?.isFuture).toBe(true);
  });

  it("минулий тиждень: майбутніх днів немає, старі дні поза вікном 30 днів", () => {
    const cells = weekCells("2026-11-30", "2026-12-12");
    expect(cells.every((cell) => cell.isFuture === false)).toBe(true);
    /* 12 грудня мінус 29 днів = 13 листопада: тиждень 2–8 листопада вже старий,
     * а 9–15 листопада старий лише до 12-го числа включно. */
    const old = weekCells("2026-11-02", "2026-12-12");
    expect(old.every((cell) => cell.isTooOld)).toBe(true);
    const edge = weekCells("2026-11-09", "2026-12-12");
    expect(edge.filter((cell) => cell.isTooOld)).toHaveLength(4);
  });

  it("межа 30 днів: сьогодні й 29 днів тому можна, 30 днів тому — ні", () => {
    expect(canCheck("2026-12-12", "2026-12-12")).toBe(true);
    expect(canCheck("2026-11-13", "2026-12-12")).toBe(true);
    expect(canCheck("2026-11-12", "2026-12-12")).toBe(false);
    expect(canCheck("2026-12-13", "2026-12-12")).toBe(false);
  });

  it("тиждень з адреси: лише понеділок у межах чотирьох минулих", () => {
    const today = "2026-12-12";
    const current = "2026-12-07";
    expect(weekParamStart(null, today)).toBe(current);
    expect(weekParamStart(current, today)).toBe(current);
    expect(weekParamStart("2026-12-08", today)).toBe(current); /* вівторок — не початок тижня */
    expect(weekParamStart("2026-12-14", today)).toBe(current); /* майбутній */
    expect(weekParamStart("2026-11-02", today)).toBe(current); /* старіше за чотири тижні */
    expect(weekParamStart("2026-11-09", today)).toBe("2026-11-09");
    expect(weeksAgo("2026-11-09", today)).toBe(MAX_PAST_WEEKS);
    expect(shiftWeek(current, -1)).toBe("2026-11-30");
  });

  it("день для сітки береться з часового поясу людини, а не з машини", () => {
    const kyivDay = todayInZone(new Date("2026-12-07T22:30:00Z"), "Europe/Kyiv");
    expect(kyivDay).toBe("2026-12-08");
    const cells = weekCells(currentWeekStart(gridToday(new Date("2026-12-07T22:30:00Z"), "Europe/Kyiv")), kyivDay);
    expect(cells.find((cell) => cell.date === "2026-12-08")?.isFuture).toBe(false);
    const nyDay = todayInZone(new Date("2026-12-07T22:30:00Z"), "America/New_York");
    expect(nyDay).toBe("2026-12-07");
  });

  it("ритм словами: щодня, 1 раз, 3 рази, 7 разів; кількість у межах 1–7", () => {
    expect(rhythmLabel("daily", 1, words)).toBe("щодня");
    expect(rhythmLabel("weekly", 1, words)).toBe("1 раз на тиждень");
    expect(rhythmLabel("weekly", 3, words)).toBe("3 рази на тиждень");
    expect(rhythmLabel("weekly", 7, words)).toBe("7 разів на тиждень");
    expect(rhythmLabel("weekly", 9, words)).toBe("7 разів на тиждень");
    expect(rhythmLabel("weekly", 0, words)).toBe("1 раз на тиждень");
  });
});
