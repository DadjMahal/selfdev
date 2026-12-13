import { describe, expect, it } from "vitest";
import { suggestCapture } from "@/features/inbox/lib/suggest";
import data from "@/features/inbox/lib/suggest.cases.json";

/**
 * Приклади згенеровано еталоном ліда (seed/inbox/suggest_reference.py).
 * Якщо тест падає, виправляється suggest.ts; приклади не редагуються.
 */
describe("suggestCapture", () => {
  it("має приклади", () => {
    expect(data.cases.length).toBeGreaterThan(60);
  });

  it.each(data.cases)("$today · $text", (example) => {
    expect(suggestCapture(example.text, example.today)).toEqual(example.expected);
  });

  it("не падає на порожньому рядку", () => {
    expect(suggestCapture("", "2026-12-14")).toEqual({
      kind: null,
      reason: null,
      dueDate: null,
      dueTime: null,
      cleanText: "",
    });
  });

  it("відхиляє дату не у форматі РРРР-ММ-ДД", () => {
    expect(() => suggestCapture("Купити квитки", "14.12.2026")).toThrow();
  });
});
