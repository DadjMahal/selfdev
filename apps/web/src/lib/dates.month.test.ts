import { describe, expect, it } from "vitest";

import { assertIsoDate, endOfMonth, monthCells } from "@/lib/dates";

describe("комірки місяця (T-136)", () => {
  it("лютий 2027 — 28 днів без зсуву", () => {
    const cells = monthCells("2027-02");
    expect(cells.filter(Boolean)).toHaveLength(28);
    expect(cells[0]).toBe("2027-02-01");
  });

  it("листопад 2026 — 30 днів, перше число в неділю (зсув 6)", () => {
    const cells = monthCells("2026-11");
    expect(cells.filter(Boolean)).toHaveLength(30);
    const firstIndex = cells.findIndex(Boolean);
    expect(firstIndex).toBe(6);
  });

  it("грудень 2026 — 31 день, зсув 1", () => {
    expect(monthCells("2026-12").filter(Boolean)).toHaveLength(31);
  });

  it("endOfMonth знає останній день", () => {
    expect(endOfMonth("2027-02-10")).toBe("2027-02-28");
    expect(endOfMonth("2026-12-01")).toBe("2026-12-31");
  });
});

describe("перевірка формату дати (T-136)", () => {
  it("на рядку іншого вигляду кидає помилку з назвою функції й значенням", () => {
    expect(() => assertIsoDate("", "monthCells")).toThrow(/monthCells/);
    expect(() => assertIsoDate("2026-1-1", "addDays")).toThrow(/2026-1-1/);
  });

  it("endOfMonth на поганому рядку повідомляє про себе", () => {
    expect(() => endOfMonth("2026-13")).toThrow(/endOfMonth/);
  });
});
