import { describe, expect, it } from "vitest";

import { canCheck, gridToday, rhythmLabel, weekCells } from "@/features/growth/lib/week";
import { todayInZone } from "@/lib/dates";

const words = { daily: "щодня", perWeek: "на тиждень", times: ["раз", "рази", "разів"] as const };

describe("тижнева сітка звичок (T-142)", () => {
  it("сірока завжди пн–нд, навіть якщо сьогодні неділя", () => {
    const sunday = weekCells("2026-12-13");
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

  it("середа: майбутні дні після середи — майбутні", () => {
    const cells = weekCells("2026-12-09");
    expect(cells.find((cell) => cell.date === "2026-12-09")?.isFuture).toBe(false);
    expect(cells.find((cell) => cell.date === "2026-12-10")?.isFuture).toBe(true);
    expect(cells.find((cell) => cell.date === "2026-12-07")?.isFuture).toBe(false);
  });

  it("межа року: тиждень 1 січня починається в минулому грудні", () => {
    const cells = weekCells("2027-01-01");
    expect(cells[0]?.date).toBe("2026-12-28");
    expect(cells[6]?.date).toBe("2027-01-03");
  });

  it("відмітити можна минулий або поточний день, майбутній — ні", () => {
    expect(canCheck("2026-12-08", "2026-12-09")).toBe(true);
    expect(canCheck("2026-12-09", "2026-12-09")).toBe(true);
    expect(canCheck("2026-12-10", "2026-12-09")).toBe(false);
  });

  it("день для сітки береться з часового поясу людини, а не з машини", () => {
    /* 22:30 UTC 7 грудня — уже 8 грудня в Києві. */
    const kyivDay = todayInZone(new Date("2026-12-07T22:30:00Z"), "Europe/Kyiv");
    expect(kyivDay).toBe("2026-12-08");
    const cells = weekCells(gridToday(new Date("2026-12-07T22:30:00Z"), "Europe/Kyiv"));
    expect(cells[0]?.date).toBe("2026-12-07");
    expect(cells.find((cell) => cell.date === "2026-12-08")?.isFuture).toBe(false);
    /* Та сама мить у Нью-Йорку — ще 7 грудня. */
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
