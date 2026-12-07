#!/usr/bin/env node
/**
 * Перевірка «тільки токени» (T-004):
 *  - жодного hex-кольору та жодного rgb()/hsl() з числовими значеннями у src/ (крім src/contracts);
 *  - жодних довільних px у класах (наприклад w-[320px]) — розміри беруться з токенів;
 *  - жодних назв шрифтів у компонентах (сімейство підставляється змінною --ms-font-*).
 * Запуск: pnpm lint:tokens
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("../src/", import.meta.url).pathname;
const allowedFiles = new Set(["styles/fonts.css"]);
const skipDirs = new Set(["contracts", "node_modules"]);

const rules = [
  { name: "hex-колір", pattern: /#[0-9a-fA-F]{3,8}\b/, hint: "використай змінну --ms-* або клас токена" },
  {
    name: "rgb()/hsl() з числовими значеннями",
    pattern: /\b(?:rgb|rgba|hsl|hsla)\(\s*[0-9.]/,
    hint: "колір має приходити з токена",
  },
  { name: "довільний px у класі", pattern: /\[[^\]\s]*px[^\]\s]*\]/, hint: "розміри беруться з токенів" },
  {
    name: "назва шрифту в компоненті",
    pattern: /Cormorant Garamond|JetBrains Mono|['"]Manrope['"]/,
    hint: "сімейство підставляє токен --ms-font-*",
  },
];

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (skipDirs.has(entry)) continue;
    const full = join(dir, entry);
    const info = statSync(full);
    if (info.isDirectory()) out.push(...walk(full));
    else if (/\.(tsx?|css)$/.test(entry)) out.push(full);
  }
  return out;
}

const problems = [];
for (const file of walk(root)) {
  const rel = relative(root, file).replaceAll("\\", "/");
  if (allowedFiles.has(rel)) continue;
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, index) => {
    for (const rule of rules) {
      if (rule.pattern.test(line)) {
        problems.push(`${rel}:${index + 1} — ${rule.name}: ${line.trim().slice(0, 120)} (${rule.hint})`);
      }
    }
  });
}

if (problems.length > 0) {
  console.error("Порушення правила «тільки токени»:");
  for (const problem of problems) console.error("  " + problem);
  process.exit(1);
}
console.log("Токени в порядку: hex-кольорів, довільних px і назв шрифтів у src/ немає");
