import modulesJson from "@/contracts/modules.json";

export interface World {
  id: string;
  title_uk: string;
  subtitle_uk: string;
  order: number;
}

export interface Module {
  id: string;
  world: string;
  route: string;
  title_uk: string;
  tz_sections: string[];
  ui_sprint: string;
  backend_stage: string;
  purpose_uk: string;
  features_uk: string[];
  ai_agents: string[];
  beyond_tz: boolean;
  /** Коло карти світів (v0.3): `core`, `next`, `later`. */
  ring: string;
}

/** Зріз шляху зі сторінки «Поступ». Статус ставить лише лід у контракті. */
export interface RoadmapPhase {
  id: string;
  status: "done" | "now" | "next" | "later";
  title_uk: string;
  result_uk: string;
  pack: string;
  modules?: string[];
}

export interface RegistrySource {
  worlds: World[];
  modules: Module[];
  ui_sprints: Record<string, string>;
  backend_stages: Record<string, string>;
  rings?: Record<string, string>;
  roadmap?: RoadmapPhase[];
}

export interface Registry {
  worlds: World[];
  modules: Module[];
  uiSprints: Record<string, string>;
  backendStages: Record<string, string>;
  /** Підписи кіл карти світів (v0.3). */
  rings: Record<string, string>;
  /** Зрізи шляху для сторінки «Поступ» (v0.3). */
  roadmap: RoadmapPhase[];
  worldById: (id: string) => World | undefined;
  moduleById: (id: string) => Module | undefined;
  moduleByRoute: (route: string) => Module | undefined;
  /**
   * Модуль для будь-якого шляху: найдовший `route`, що дорівнює шляху або є його
   * префіксом до `/`. `/knowledge/atlas/x` → atlas, `/knowledge/x` → knowledge,
   * `/journalx` → нічого.
   */
  moduleForPath: (pathname: string) => Module | undefined;
  modulesOfWorld: (worldId: string) => Module[];
  neighboursOf: (moduleId: string) => Module[];
  worldsWithModules: () => { world: World; modules: Module[] }[];
}

function normaliseRoute(route: string): string {
  if (route.length > 1 && route.endsWith("/")) return route.slice(0, -1);
  return route;
}

/**
 * Реєстр модулів — єдине джерело навігації, сторінок і карти світів.
 * Приймає будь-яке джерело тієї самої форми, щоб тести могли підставити власне
 * (перевірка «новий модуль у реєстрі = новий пункт меню і сторінка без змін у коді»).
 */
export function createRegistry(source: RegistrySource): Registry {
  const worlds = [...source.worlds].sort((a, b) => a.order - b.order);
  const modules = [...source.modules];
  const byWorld = new Map<string, Module[]>();
  for (const world of worlds) byWorld.set(world.id, []);
  for (const item of modules) {
    const list = byWorld.get(item.world);
    if (list) list.push(item);
  }

  return {
    worlds,
    modules,
    uiSprints: source.ui_sprints,
    backendStages: source.backend_stages,
    rings: source.rings ?? {},
    roadmap: source.roadmap ?? [],
    worldById: (id) => worlds.find((world) => world.id === id),
    moduleById: (id) => modules.find((module) => module.id === id),
    moduleByRoute: (route) =>
      modules.find((module) => normaliseRoute(module.route) === normaliseRoute(route)),
    moduleForPath: (pathname) => {
      const path = normaliseRoute(pathname);
      let best: Module | undefined;
      for (const entry of modules) {
        const route = normaliseRoute(entry.route);
        const matches = path === route || path.startsWith(route + "/");
        if (!matches) continue;
        if (!best || route.length > normaliseRoute(best.route).length) best = entry;
      }
      return best;
    },
    modulesOfWorld: (worldId) => byWorld.get(worldId) ?? [],
    neighboursOf: (moduleId) => {
      const current = modules.find((module) => module.id === moduleId);
      if (!current) return [];
      return (byWorld.get(current.world) ?? []).filter((module) => module.id !== moduleId);
    },
    worldsWithModules: () =>
      worlds.map((world) => ({ world, modules: byWorld.get(world.id) ?? [] })),
  };
}

export const registry: Registry = createRegistry(modulesJson as RegistrySource);
