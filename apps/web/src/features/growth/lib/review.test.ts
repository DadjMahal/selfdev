import { describe, expect, it } from "vitest";

import { emptyAnswers, focusItems, reviewBody, reviewTitle } from "@/features/growth/lib/review";

const headings = { worked: "Що вдалося", change: "Що змінити", focus: "Фокус" };

describe("тижневий огляд (T-120)", () => {
  it("заголовок містить діапазон тижня", () => {
    expect(reviewTitle("2026-12-07", "2026-12-13", "Тижневий огляд")).toContain("7");
    expect(reviewTitle("2026-12-07", "2026-12-13", "Тижневий огляд")).toContain("13");
  });

  it("порожні відповіді дають тире, а не порожній текст", () => {
    const body = reviewBody(emptyAnswers, headings);
    expect(body).toContain("## Що вдалося");
    expect(body.split("—").length).toBeGreaterThan(1);
  });

  it("фокус стає списком у тексті огляду", () => {
    const body = reviewBody({ worked: "a", change: "b", focus: ["перше", "друге"] }, headings);
    expect(body).toContain("- перше");
    expect(body).toContain("- друге");
  });

  it("порожні пункти фокусу не створюють завдань", () => {
    expect(focusItems({ worked: "", change: "", focus: [" ", "робити"] })).toEqual(["робити"]);
  });
});
