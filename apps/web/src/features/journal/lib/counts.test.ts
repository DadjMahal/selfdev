import { describe, expect, it } from "vitest";

import { totalLabelFor } from "@/features/journal/lib/counts";

const words = { foundOne: "1 запис", foundFew: "{count} записи", foundMany: "{count} записів" };

describe("підпис кількості (T-136)", () => {
  it("однина", () => {
    expect(totalLabelFor(1, words)).toBe("1 запис");
  });
  it("два-чотири", () => {
    expect(totalLabelFor(3, words)).toBe("3 записи");
  });
  it("п’ять і більше", () => {
    expect(totalLabelFor(7, words)).toBe("7 записів");
  });
  it("одинадцять-чотирнадцять — завжди «записів»", () => {
    expect(totalLabelFor(12, words)).toBe("12 записів");
  });
});
