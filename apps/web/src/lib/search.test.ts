import { describe, expect, it } from "vitest";

import { matchesQuery, normalizeSearch } from "@/lib/search";

describe("пошук у палітрі (T-122)", () => {
  it("не розрізняє регістр", () => {
    expect(normalizeSearch("Новий Запис")).toBe("новий запис");
  });

  it("зводить різні апострофи до одного", () => {
    expect(normalizeSearch("п’ять")).toBe(normalizeSearch("пʼять"));
    expect(normalizeSearch("п'ять")).toBe(normalizeSearch("п’ять"));
  });

  it("прибирає зайві пробіли", () => {
    expect(normalizeSearch("  тижневий   огляд ")).toBe("тижневий огляд");
  });

  it("порожній запит збігається з усім", () => {
    expect(matchesQuery("Щоденник", "")).toBe(true);
  });

  it("знаходить за частиною слова з апострофом", () => {
    expect(matchesQuery("Здоровʼя", "здоров’я")).toBe(true);
  });
});
