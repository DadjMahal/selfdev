import { describe, expect, it } from "vitest";
import { createRegistry, type Module, type RegistrySource, type World } from "@/lib/registry";

const worlds: World[] = [
  { id: "self", title_uk: "Я", subtitle_uk: "Внутрішній світ", order: 1 },
  { id: "knowledge", title_uk: "Знання", subtitle_uk: "Те, що я вивчаю", order: 2 },
];

function module(overrides: Partial<Module> & Pick<Module, "id" | "route" | "world">): Module {
  return {
    title_uk: overrides.id,
    tz_sections: [],
    ui_sprint: "F1",
    backend_stage: "B1",
    purpose_uk: "Призначення",
    features_uk: ["Можливість"],
    ai_agents: [],
    beyond_tz: false,
    ring: "core",
    ...overrides,
  };
}

function source(modules: Module[]): RegistrySource {
  return {
    worlds,
    modules,
    ui_sprints: { F1: "Світ «Я»" },
    backend_stages: { B1: "«Я»: щоденник" },
  };
}

describe("реєстр модулів", () => {
  it("сортує світи за order і групує модулі за світом", () => {
    const registry = createRegistry(
      source([
        module({ id: "atlas", route: "/knowledge/atlas", world: "knowledge" }),
        module({ id: "today", route: "/today", world: "self" }),
      ]),
    );

    expect(registry.worlds.map((world) => world.id)).toEqual(["self", "knowledge"]);
    expect(registry.modulesOfWorld("self").map((entry) => entry.id)).toEqual(["today"]);
    expect(registry.modulesOfWorld("knowledge").map((entry) => entry.id)).toEqual(["atlas"]);
  });

  it("додавання модуля в реєстр дає новий пункт навігації без змін у коді", () => {
    const registry = createRegistry(
      source([
        module({ id: "today", route: "/today", world: "self", title_uk: "Сьогодні" }),
        module({ id: "new-module", route: "/new-module", world: "self", title_uk: "Новий модуль" }),
      ]),
    );

    const groups = registry.worldsWithModules();
    const selfModules = groups.find((group) => group.world.id === "self")?.modules ?? [];
    expect(selfModules.map((entry) => entry.title_uk)).toEqual(["Сьогодні", "Новий модуль"]);
  });

  it("маршрут нового модуля розв'язується, невідомий — ні", () => {
    const registry = createRegistry(
      source([module({ id: "new-module", route: "/new-module", world: "self" })]),
    );

    expect(registry.moduleByRoute("/new-module")?.id).toBe("new-module");
    expect(registry.moduleByRoute("/new-module/")?.id).toBe("new-module");
    expect(registry.moduleByRoute("/nema-takoho")).toBeUndefined();
  });

  it("сусідні модулі — це інші модулі того самого світу", () => {
    const registry = createRegistry(
      source([
        module({ id: "today", route: "/today", world: "self" }),
        module({ id: "journal", route: "/journal", world: "self" }),
        module({ id: "atlas", route: "/knowledge/atlas", world: "knowledge" }),
      ]),
    );

    expect(registry.neighboursOf("today").map((entry) => entry.id)).toEqual(["journal"]);
    expect(registry.neighboursOf("nema")).toEqual([]);
  });

  it("реєстр із контракту містить 25 модулів у 6 світах", async () => {
    const { registry } = await import("@/lib/registry");
    expect(registry.modules).toHaveLength(25);
    expect(registry.worlds).toHaveLength(6);
    expect(registry.modules.every((entry) => entry.route.startsWith("/"))).toBe(true);
  });
});


// Спільний реєстр із реальних контрактів: перевіряємо вкладені маршрути на ньому.
const shared = createRegistry({
  worlds,
  modules: [
    module({ id: "today", route: "/today", world: "self" }),
    module({ id: "journal", route: "/journal", world: "self" }),
    module({ id: "growth", route: "/growth", world: "self" }),
    module({ id: "knowledge", route: "/knowledge", world: "knowledge" }),
    module({ id: "atlas", route: "/knowledge/atlas", world: "knowledge" }),
  ],
  ui_sprints: { F1: "Світ «Я»" },
  backend_stages: { B1: "«Я»: щоденник" },
});

describe("moduleForPath: вкладені маршрути (R-09)", () => {
  it("бере найдовший маршрут, що є префіксом шляху", () => {
    expect(shared.moduleForPath("/knowledge/atlas/x")?.id).toBe("atlas");
    expect(shared.moduleForPath("/knowledge/atlas")?.id).toBe("atlas");
    expect(shared.moduleForPath("/knowledge/x")?.id).toBe("knowledge");
    expect(shared.moduleForPath("/knowledge")?.id).toBe("knowledge");
  });

  it("не приймає сусідній шлях за префікс", () => {
    expect(shared.moduleForPath("/journalx")).toBeUndefined();
    expect(shared.moduleForPath("/growthx/habits")).toBeUndefined();
  });

  it("кінцевий слеш не заважає", () => {
    expect(shared.moduleForPath("/growth/habits/")?.id).toBe("growth");
  });

  it("для кожної сторінки світу «Я» знаходить свій модуль", () => {
    expect(shared.moduleForPath("/today")?.id).toBe("today");
    expect(shared.moduleForPath("/journal/new")?.id).toBe("journal");
    expect(shared.moduleForPath("/growth/goals/123")?.id).toBe("growth");
    expect(shared.moduleForPath("/growth/review")?.id).toBe("growth");
  });
});
