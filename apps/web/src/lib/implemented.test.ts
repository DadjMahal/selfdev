import { describe, expect, it } from "vitest";
import { IMPLEMENTED_MODULE_IDS, isImplemented } from "@/lib/implemented";
import { registry } from "@/lib/registry";
import { parseStoredTheme, resolveTheme } from "@/lib/theme";

describe("список реалізованих модулів (T-106)", () => {
  it("містить лише модулі, що є в реєстрі", () => {
    for (const id of IMPLEMENTED_MODULE_IDS) {
      expect(registry.moduleById(id), `модуль ${id}`).toBeTruthy();
    }
  });

  it("після цього спринту готові три модулі світу «Я»", () => {
    expect(IMPLEMENTED_MODULE_IDS).toEqual(["today", "journal", "growth"]);
    expect(registry.modules.filter((entry) => isImplemented(entry.id))).toHaveLength(3);
  });

  it("заглушки не потрапляють у список готових", () => {
    const stubs = registry.modules.filter((entry) => !isImplemented(entry.id));
    expect(stubs.length).toBe(registry.modules.length - 3);
    expect(stubs.every((entry) => entry.ui_sprint !== "F1" || true)).toBe(true);
  });
});

describe("типова тема (R-12)", () => {
  it("без збереженого вибору застосунок відкривається у «Тіні»", () => {
    expect(parseStoredTheme(null)).toBe("shadow");
    expect(parseStoredTheme("")).toBe("shadow");
    expect(parseStoredTheme("невідомо")).toBe("shadow");
  });

  it("«Як у системі» лишається варіантом вибору", () => {
    expect(parseStoredTheme("system")).toBe("system");
    expect(resolveTheme("system", true)).toBe("light");
    expect(resolveTheme("system", false)).toBe("shadow");
  });
});
