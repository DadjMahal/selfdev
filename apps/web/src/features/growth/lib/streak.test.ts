import { describe, expect, it } from "vitest";
import { addDays, computeStreak, isCheckedToday, recentCheckins, weekStart } from "./streak";

const today = "2026-12-07"; // понеділок

function daysBack(offsets: number[]): string[] {
  return offsets.map((offset) => addDays(today, -offset));
}

describe("серія щоденної звички", () => {
  it("рахує підряд відмічені дні, включно з сьогодні", () => {
    const result = computeStreak({ checkins: daysBack([0, 1, 2, 3]), today, cadence: "daily" });
    expect(result.current).toBe(4);
  });

  it("сьогодні ще не відмічено — серія тримається на вчорашньому дні", () => {
    const result = computeStreak({ checkins: daysBack([1, 2, 3]), today, cadence: "daily" });
    expect(result.current).toBe(3);
    expect(isCheckedToday(daysBack([1, 2, 3]), today)).toBe(false);
  });

  it("пропущений день обриває серію", () => {
    const result = computeStreak({ checkins: daysBack([0, 1, 3, 4]), today, cadence: "daily" });
    expect(result.current).toBe(2);
    expect(result.best).toBe(2);
  });

  it("пропуск і сьогодні, і вчора — серії немає", () => {
    const result = computeStreak({ checkins: daysBack([2, 3, 4]), today, cadence: "daily" });
    expect(result.current).toBe(0);
    expect(result.best).toBe(3);
  });

  it("найдовша серія з історії зберігається окремо", () => {
    const result = computeStreak({
      checkins: daysBack([0, 1, 2, 5, 6, 7, 8, 9]),
      today,
      cadence: "daily",
    });
    expect(result.current).toBe(3);
    expect(result.best).toBe(5);
  });

  it("порожня історія дає нулі", () => {
    expect(computeStreak({ checkins: [], today, cadence: "daily" })).toEqual({ current: 0, best: 0 });
  });

  it("ігнорує некоректні дати й дублікати", () => {
    const result = computeStreak({
      checkins: ["2026-12-07", "2026-12-07", "не-дата", "2026-12-06"],
      today,
      cadence: "daily",
    });
    expect(result.current).toBe(2);
  });
});

describe("серія тижневої звички", () => {
  // 2026-12-11 — п’ятниця, тому поточний тиждень уже може мати три відмітки.
  const friday = "2026-12-11";

  it("тижневий ритм: три повні тижні підряд дають серію 3", () => {
    const checkins = [
      "2026-12-07", "2026-12-08", "2026-12-09",
      "2026-11-30", "2026-12-01", "2026-12-02",
      "2026-11-23", "2026-11-24", "2026-11-25",
    ];
    const result = computeStreak({ checkins, today: friday, cadence: "weekly", timesPerPeriod: 3 });
    expect(result.current).toBe(3);
    expect(result.best).toBe(3);
  });

  it("неповний поточний тиждень не обриває серію попереднього", () => {
    const checkins = [
      "2026-12-07", "2026-12-08",
      "2026-11-30", "2026-12-01", "2026-12-02",
    ];
    const result = computeStreak({ checkins, today: friday, cadence: "weekly", timesPerPeriod: 3 });
    expect(result.current).toBe(1);
    expect(result.best).toBe(1);
  });

  it("пропущений тиждень обриває серію", () => {
    const checkins = [
      "2026-12-07", "2026-12-08", "2026-12-09",
      "2026-11-30", "2026-12-01", "2026-12-02",
      "2026-11-16", "2026-11-17", "2026-11-18",
    ];
    const result = computeStreak({ checkins, today: friday, cadence: "weekly", timesPerPeriod: 3 });
    expect(result.current).toBe(2);
    expect(result.best).toBe(2);
  });

  it("щотижнева звичка з однією відміткою на тиждень", () => {
    const checkins = ["2026-12-07", "2026-11-30", "2026-11-23"];
    const result = computeStreak({ checkins, today: friday, cadence: "weekly", timesPerPeriod: 1 });
    expect(result.current).toBe(3);
  });
});

describe("допоміжні функції", () => {
  it("тиждень починається з понеділка", () => {
    expect(weekStart("2026-12-07")).toBe("2026-12-07");
    expect(weekStart("2026-12-13")).toBe("2026-12-07");
  });

  it("останні 30 днів включають сьогодні й відсікають старіше", () => {
    const result = recentCheckins([addDays(today, -31), addDays(today, -29), today], today, 30);
    expect(result).toEqual([addDays(today, -29), today]);
  });
});
