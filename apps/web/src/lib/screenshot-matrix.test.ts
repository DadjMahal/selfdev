import { describe, expect, it } from "vitest";

import { registry } from "@/lib/registry";
import { F1_SCREENS, PENDING, PENDING_ROUTES, STATE_SCREENS } from "../../e2e/matrix";

describe("матриця знімків покриває екрани спринту (T-125, T-129)", () => {
  const routes = new Set(F1_SCREENS.map((screen) => screen.route));

  it("кожен модуль світу «Я» має рядок матриці", () => {
    const f1 = registry.modules.filter((entry) => entry.ui_sprint === "F1");
    expect(f1.length).toBeGreaterThan(0);
    for (const entry of f1) {
      const route = `/${entry.id}`;
      expect(routes.has(route), `немає рядка для ${entry.id}`).toBe(true);
    }
  });

  it("кожен PENDING має номер завдання і маршрут із матриці", () => {
    for (const item of PENDING) {
      expect(item.task).toMatch(/^T-[0-9]+$/);
      expect(routes.has(item.route), `${item.route} поза матрицею`).toBe(true);
      expect(PENDING_ROUTES.has(item.route)).toBe(true);
    }
  });

  it("стани знімаються лише для маршрутів із матриці", () => {
    for (const state of STATE_SCREENS) {
      expect(routes.has(state.route), `стан для ${state.route}`).toBe(true);
    }
  });
});
