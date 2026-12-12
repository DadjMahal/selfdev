import { describe, expect, it } from "vitest";

import {
  changeOf,
  chartPoints,
  moodChangeOf,
  percentChange,
  periodRange,
  polyline,
  previousRange,
  rangeLength,
  shiftAnchor,
} from "@/features/journal/lib/summary";

describe("періоди підсумків (T-145)", () => {
  it("тиждень пн–нд і повний місяць", () => {
    expect(periodRange("week", "2026-12-09")).toEqual({ from: "2026-12-07", to: "2026-12-13" });
    expect(periodRange("month", "2026-12-09")).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(periodRange("month", "2026-02-10")).toEqual({ from: "2026-02-01", to: "2026-02-28" });
  });

  it("свій період бере задані дати, а без них — тиждень", () => {
    expect(periodRange("custom", "2026-12-09", { from: "2026-11-01", to: "2026-11-30" })).toEqual({
      from: "2026-11-01",
      to: "2026-11-30",
    });
    expect(periodRange("custom", "2026-12-09", { from: "2026-11-30", to: "2026-11-01" })).toEqual({
      from: "2026-12-07",
      to: "2026-12-13",
    });
    expect(periodRange("custom", "2026-12-09")).toEqual({ from: "2026-12-07", to: "2026-12-13" });
  });

  it("«назад» і «вперед» для тижня й місяця, з переходом через рік", () => {
    expect(periodRange("week", shiftAnchor("week", "2026-12-09", -1))).toEqual({
      from: "2026-11-30",
      to: "2026-12-06",
    });
    expect(shiftAnchor("month", "2026-01-15", -1)).toBe("2025-12-31");
    expect(shiftAnchor("month", "2026-01-15", 1)).toBe("2026-02-01");
    expect(shiftAnchor("month", "2026-12-20", 1)).toBe("2027-01-01");
  });

  it("попередній період такої самої довжини", () => {
    expect(previousRange({ from: "2026-12-07", to: "2026-12-13" })).toEqual({
      from: "2026-11-30",
      to: "2026-12-06",
    });
    /* Місяць — 31 день, тому попередній період такої самої довжини починається 31 жовтня. */
    expect(previousRange({ from: "2026-12-01", to: "2026-12-31" })).toEqual({
      from: "2026-10-31",
      to: "2026-11-30",
    });
    expect(rangeLength({ from: "2026-12-07", to: "2026-12-13" })).toBe(7);
  });

  it("відсоткова різниця без ділення на нуль", () => {
    expect(percentChange(6, 4)).toBe(50);
    expect(percentChange(4, 6)).toBe(-33);
    expect(percentChange(0, 0)).toBe(0);
    expect(percentChange(5, 0)).toBeNull();
  });
});

describe("геометрія графіка настрою (T-145)", () => {
  const range = { from: "2026-12-07", to: "2026-12-13" };
  const size = { width: 320, height: 120 };

  it("точки лежать у межах полотна й не виходять за період", () => {
    const points = chartPoints(
      [
        { date: "2026-12-07", mood: 1 },
        { date: "2026-12-10", mood: 5 },
        { date: "2026-12-01", mood: 3 },
        { date: "2026-12-20", mood: 2 },
      ],
      range,
      size,
    );
    expect(points.map((point) => point.date)).toEqual(["2026-12-07", "2026-12-10"]);
    for (const point of points) {
      expect(point.x).toBeGreaterThanOrEqual(0);
      expect(point.x).toBeLessThanOrEqual(size.width);
      expect(point.y).toBeGreaterThanOrEqual(0);
      expect(point.y).toBeLessThanOrEqual(size.height);
    }
  });

  it("перший день — ліворуч, останній — праворуч; настрій 5 вище за 1", () => {
    const points = chartPoints(
      [
        { date: "2026-12-07", mood: 3 },
        { date: "2026-12-13", mood: 3 },
        { date: "2026-12-08", mood: 1 },
        { date: "2026-12-09", mood: 5 },
      ],
      range,
      size,
      10,
    );
    const first = points.find((point) => point.date === "2026-12-07");
    const last = points.find((point) => point.date === "2026-12-13");
    expect(first?.x).toBe(10);
    expect(last?.x).toBe(size.width - 10);
    const low = points.find((point) => point.date === "2026-12-08");
    const high = points.find((point) => point.date === "2026-12-09");
    expect((high?.y ?? 0) < (low?.y ?? 0)).toBe(true);
  });

  it("порожній список дає порожню ламану, а не «NaN»", () => {
    expect(polyline(chartPoints([], range, size))).toBe("");
  });
});

describe("порівняння періодів словами (T-203)", () => {
  it("більше, менше, без змін", () => {
    expect(changeOf(12, 9)).toEqual({ direction: "up", amount: 3 });
    expect(changeOf(9, 12)).toEqual({ direction: "down", amount: 3 });
    expect(changeOf(7, 7)).toEqual({ direction: "same", amount: 0 });
  });

  it("порожній попередній період: рахуємо від нуля, а не ділимо", () => {
    expect(changeOf(4, 0)).toEqual({ direction: "up", amount: 4 });
    expect(changeOf(0, 0)).toEqual({ direction: "same", amount: 0 });
  });

  it("настрій: десята частка й відсутність даних", () => {
    expect(moodChangeOf(3.6, 3.2)).toEqual({ direction: "up", amount: 0.4 });
    expect(moodChangeOf(2.4, 3)).toEqual({ direction: "down", amount: 0.6 });
    expect(moodChangeOf(3, null)).toBeNull();
    expect(moodChangeOf(null, 3)).toBeNull();
    expect(moodChangeOf(null, null)).toBeNull();
  });
});
