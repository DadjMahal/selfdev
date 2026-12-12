import { describe, expect, it } from "vitest";

import {
  goalDateLabel,
  groupByHorizon,
  moveItem,
  stepsLabel,
  stepsProgress,
} from "@/features/growth/lib/goals";

describe("екран цілей (T-143)", () => {
  it("групи «Довгі» і «Короткі» зберігають порядок усередині", () => {
    const groups = groupByHorizon([
      { horizon: "long", title: "a" },
      { horizon: "short", title: "b" },
      { horizon: "long", title: "c" },
    ]);
    expect(groups.long.map((goal) => goal.title)).toEqual(["a", "c"]);
    expect(groups.short.map((goal) => goal.title)).toEqual(["b"]);
  });

  it("порожній список дає дві порожні групи", () => {
    const groups = groupByHorizon([]);
    expect(groups.long).toEqual([]);
    expect(groups.short).toEqual([]);
  });

  it("напис «3 з 5 кроків»", () => {
    const words = { of: "з", steps: "кроків" };
    expect(stepsLabel(3, 5, words)).toBe("3 з 5 кроків");
    expect(stepsLabel(0, 2, words)).toBe("0 з 2 кроків");
  });

  it("прогрес за кроками: без кроків — 0, половина — 50", () => {
    expect(stepsProgress([])).toBe(0);
    expect(stepsProgress([{ done: true }, { done: false }])).toBe(50);
    expect(stepsProgress([{ done: true }, { done: true }, { done: false }])).toBe(67);
  });

  it("переміщення кроку не виходить за межі", () => {
    expect(moveItem(["a", "b", "c"], 2, -1)).toEqual(["a", "c", "b"]);
    expect(moveItem(["a", "b", "c"], 0, 1)).toEqual(["b", "a", "c"]);
    expect(moveItem(["a", "b", "c"], 0, -1)).toEqual(["a", "b", "c"]);
    expect(moveItem(["a", "b", "c"], 2, 1)).toEqual(["a", "b", "c"]);
    /* Початковий масив не змінюється. */
    const source = ["a", "b"];
    moveItem(source, 0, 1);
    expect(source).toEqual(["a", "b"]);
  });

  it("дата цілі: майбутня без позначки, минула — «минула», без дати — нічого", () => {
    const words = { until: "до", past: "минула" };
    const format = (iso: string) => iso.slice(8, 10);
    expect(goalDateLabel("2026-12-20", "2026-12-12", words, format)).toBe("до 20");
    expect(goalDateLabel("2026-12-01", "2026-12-12", words, format)).toBe("до 01 · минула");
    expect(goalDateLabel("2026-12-12", "2026-12-12", words, format)).toBe("до 12");
    expect(goalDateLabel(null, "2026-12-12", words, format)).toBeNull();
  });
});
