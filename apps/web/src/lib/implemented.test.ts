import fs from "node:fs";
import path from "node:path";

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

  it("список збігається з модулями світу «Я», які вже мають сторінку", () => {
    expect(IMPLEMENTED_MODULE_IDS).toEqual(["today", "inbox", "journal", "growth"]);
    expect(registry.modules.filter((entry) => isImplemented(entry.id))).toHaveLength(4);
  });

  it("кожен готовий модуль має власну сторінку, а не заглушку (I-05)", () => {
    const group = path.join(process.cwd(), "src/app/(app)");
    for (const id of IMPLEMENTED_MODULE_IDS) {
      const page = path.join(group, id, "page.tsx");
      expect(fs.existsSync(page), `немає власної сторінки для ${id}: ${page}`).toBe(true);
    }
  });

  it("решта модулів своїх сторінок не має", () => {
    const group = path.join(process.cwd(), "src/app/(app)");
    for (const entry of registry.modules) {
      if (isImplemented(entry.id)) continue;
      expect(fs.existsSync(path.join(group, entry.id, "page.tsx")), `сторінка-заглушка для ${entry.id}`).toBe(false);
    }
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
