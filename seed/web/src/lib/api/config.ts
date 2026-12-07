// ОПОРНИЙ КОД ЛІДА для T-007. Перенести в apps/web/src/lib/api/config.ts.
// Шов «мок ↔ Laravel»: кожен модуль перемикається окремо, без змін у компонентах.

export type ApiModule = "me" | "today" | "journal" | "growth";

const MOCK_BASE = "/mock-api/v1";
const REAL_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/v1";

const realModules = new Set(
  (process.env.NEXT_PUBLIC_REAL_MODULES ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
);

/** true, якщо модуль уже обслуговує Laravel. "*" вмикає всі модулі. */
export function isReal(module: ApiModule): boolean {
  return realModules.has("*") || realModules.has(module);
}

export function baseUrl(module: ApiModule): string {
  return isReal(module) ? REAL_BASE : MOCK_BASE;
}
