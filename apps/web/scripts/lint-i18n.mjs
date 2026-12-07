#!/usr/bin/env node
/**
 * Перевірка словника (T-008): у компонентах, сторінках і хуках немає рядків кирилицею.
 * Тексти інтерфейсу живуть лише в src/i18n/. Дані (фікстури мок-API, контракти) —
 * не тексти інтерфейсу, тому src/mocks/ і src/contracts/ виключені.
 * Запуск: pnpm lint:i18n
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const SRC = join(process.cwd(), "src");
const SKIP_PREFIXES = ["i18n/", "mocks/", "contracts/"];
const CYRILLIC = /[\u0400-\u04FF]/;

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx)$/.test(entry) && !entry.includes(".test.")) out.push(full);
  }
  return out;
}

const problems = [];
for (const file of walk(SRC)) {
  const rel = relative(SRC, file).replaceAll("\\", "/");
  if (SKIP_PREFIXES.some((prefix) => rel.startsWith(prefix))) continue;

  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("//") || trimmed.startsWith("*") || trimmed.startsWith("/*")) return;
    // прибираємо коментар у кінці рядка, щоб перевіряти лише код
    const code = line.replace(/\s\/\/.*$/, "");
    if (CYRILLIC.test(code)) {
      problems.push(`${rel}:${index + 1} — ${trimmed.slice(0, 110)}`);
    }
  });
}

if (problems.length > 0) {
  console.error("Кирилиця поза словником (src/i18n/uk.ts):");
  for (const problem of problems) console.error("  " + problem);
  process.exit(1);
}
console.log("Словник у порядку: у компонентах немає рядків кирилицею поза i18n");
