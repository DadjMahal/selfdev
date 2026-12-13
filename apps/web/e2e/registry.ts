import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface ModuleEntry {
  id: string;
  world: string;
  route: string;
  title_uk: string;
}

export interface Registry {
  worlds: { id: string; title_uk: string; order: number }[];
  modules: ModuleEntry[];
}

/** Модулі беремо з контракту, а не з коду: тест не знає про них нічого наперед. */
export function loadRegistry(): Registry {
  const file = join(process.cwd(), "src", "contracts", "modules.json");
  return JSON.parse(readFileSync(file, "utf8")) as Registry;
}

export const EXTRA_ROUTES: { route: string; title: string }[] = [
  { route: "/design", title: "Дизайн-система" },
  { route: "/map", title: "Карта світів" },
  { route: "/changes", title: "Що нового" },
  { route: "/progress", title: "Де ми зараз" },
];

/* Усі маршрути, які мають мати знімок і димовий тест: 25 модулів + службові сторінки. */
export function allRoutes(): { route: string; title: string }[] {
  const registry = loadRegistry();
  const modules = registry.modules.map((entry) => ({ route: entry.route, title: entry.title_uk }));
  return [...modules, ...EXTRA_ROUTES];
}

export function slugFor(route: string): string {
  return route.replace(/^\//, "").replaceAll("/", "-") || "root";
}

export function slugForWorld(worldId: string): string {
  return worldId;
}

export const THEMES = ["shadow", "light"] as const;
export const WIDTHS = [390, 1280] as const;
