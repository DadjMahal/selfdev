import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/**
 * Дані йдуть лише через шов: компонент → хук у features/<модуль>/api.ts → lib/api/client.ts.
 * Тому в компонентах і сторінках не має бути прямих викликів fetch.
 * Дозволені місця: lib/api/client.ts, route handlers мок-API та їхній шов.
 */
const SRC = join(process.cwd(), "src");
const ALLOWED = [
  "lib/api/client.ts",
  // Службова адреса поза контрактом (скидання демо-даних), T-109.
  "lib/api/dev.ts",
  "app/mock-api/v1/[[...path]]/route.ts",
  "mocks/",
];

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else if (/\.(tsx?|mjs)$/.test(entry) && !entry.includes(".test.")) files.push(full);
  }
  return files;
}

describe("шов даних", () => {
  it("компоненти, сторінки та хуки не викликають fetch напряму", () => {
    const offenders: string[] = [];
    for (const file of walk(SRC)) {
      const rel = relative(SRC, file).replaceAll("\\", "/");
      if (ALLOWED.some((allowed) => (allowed.endsWith("/") ? rel.startsWith(allowed) : rel === allowed))) {
        continue;
      }
      const source = readFileSync(file, "utf8");
      if (/\bfetch\s*\(/.test(source)) offenders.push(rel);
    }
    expect(offenders).toEqual([]);
  });
});
