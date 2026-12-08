#!/usr/bin/env node
/**
 * Перевірка правила «одне джерело часу в моках» (T-101).
 *
 * У src/mocks/ заборонено `new Date()` і `Date.now()` поза src/mocks/clock.ts:
 * інакше «сьогодні» фіксується при старті сервера, і після опівночі план дня
 * та серії звичок рахуються від учора (зауваження R-03).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const MOCKS = join(ROOT, "src", "mocks");
const ALLOWED = join(MOCKS, "clock.ts");
const PATTERN = /new\s+Date\s*\(|Date\.now\s*\(/g;

function walk(directory) {
  const entries = [];
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) entries.push(...walk(path));
    else if (/\.(ts|tsx)$/.test(path)) entries.push(path);
  }
  return entries;
}

const violations = [];
for (const file of walk(MOCKS)) {
  if (file === ALLOWED || file.endsWith(".test.ts")) continue;
  const text = readFileSync(file, "utf8");
  text.split("\n").forEach((line, index) => {
    if (PATTERN.test(line)) {
      violations.push(`${relative(ROOT, file)}:${index + 1}: ${line.trim()}`);
    }
    PATTERN.lastIndex = 0;
  });
}

if (violations.length > 0) {
  console.error("Час у моках береться лише з src/mocks/clock.ts. Знайдено:");
  for (const violation of violations) console.error("  " + violation);
  process.exit(1);
}

console.log("Час у моках у порядку: new Date() є лише в src/mocks/clock.ts");
