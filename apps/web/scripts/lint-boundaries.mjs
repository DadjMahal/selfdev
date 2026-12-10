/**
 * Межі модулів (T-136, I-09).
 *
 * features/<a> не імпортує з features/<b>: спільне живе в lib/ і components/patterns.
 * Єдиний виняток — зведений екран features/today, якому дозволено брати api.ts
 * модулів journal, growth і me (D-024).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const SRC = join(process.cwd(), "src", "features");
const ALLOWED = {
  today: [/^@\/features\/(journal|growth|me)\/api$/, /^@\/features\/today\//],
};

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx)$/.test(entry)) out.push(full);
  }
  return out;
}

const problems = [];

for (const file of walk(SRC)) {
  const rel = relative(SRC, file).split("\\").join("/");
  const owner = rel.split("/")[0];
  if (!owner) continue;
  const source = readFileSync(file, "utf8");
  const imports = [...source.matchAll(/from\s+"(@\/features\/[^"]+)"/g)].map((match) => match[1]);
  for (const specifier of imports) {
    const target = specifier.split("/")[2];
    if (!target || target === owner) continue;
    const allowed = (ALLOWED[owner] ?? []).some((pattern) => pattern.test(specifier));
    if (!allowed) problems.push(`${rel}: ${specifier}`);
  }
}

if (problems.length > 0) {
  console.error("Порушено межі модулів (features/a -> features/b):");
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

console.log("Межі модулів у порядку: features/* не імпортують одне одного");
