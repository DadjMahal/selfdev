import { describe, expect, it } from "vitest";
import { countLabel, formatDateLong, formatDateShort, formatNumber, plural } from "./format";

describe("форматування через Intl", () => {
  it("дата великим форматом виглядає як «понеділок, 7 грудня»", () => {
    expect(formatDateLong("2026-12-07")).toBe("понеділок, 7 грудня");
  });

  it("коротка дата — український порядок", () => {
    expect(formatDateShort("2026-12-07")).toBe("07.12.2026");
  });

  it("числа розділяються нерозривним пробілом (як дає Intl для uk)", () => {
    // Intl використовує U+00A0/U+202F, а не звичайний пробіл — це правильно для типографіки.
    expect(formatNumber(1234)).toMatch(/^1[\s  ]234$/);
  });

  it("множина за правилами uk", () => {
    const forms = ["запис", "записи", "записів"] as const;
    expect(plural(1, forms)).toBe("запис");
    expect(plural(3, forms)).toBe("записи");
    expect(plural(5, forms)).toBe("записів");
    expect(plural(21, forms)).toBe("запис");
    expect(plural(11, forms)).toBe("записів");
  });

  it("підпис із числом і множиною", () => {
    expect(countLabel(3, ["запис", "записи", "записів"])).toBe("3 записи");
  });
});
