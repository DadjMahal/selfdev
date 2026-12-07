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
