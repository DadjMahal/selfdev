import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Мітка версії для «Службового» (T-140).
 *
 * У dev-режимі коміт і гілка читаються під час кожного запиту з теки `.git` робочої
 * копії, тому мітка показує поточний код без перезапуску контейнера. Розбір файлів —
 * чисті функції, щоб їх можна було перевірити без справжнього репозиторію.
 * Будь-яка помилка читання дає `unknown` і не ламає сторінку.
 */

export const UNKNOWN = "unknown";

const SHA = /^[0-9a-f]{7,40}$/i;

export type RepoInfo = {
  /** Короткий SHA (7 символів) або `unknown`. */
  commit: string;
  /** Назва гілки без `refs/heads/`, `HEAD` для від'єднаного стану, `unknown` без теки. */
  branch: string;
};

/** Розбирає вміст `.git/HEAD`: посилання на гілку або сам SHA (від'єднаний HEAD). */
export function parseHead(content: string): { ref: string | null; commit: string | null } {
  const first = content.split("\n")[0]?.trim() ?? "";
  if (first === "") return { ref: null, commit: null };
  if (first.startsWith("ref:")) {
    const ref = first.slice(4).trim();
    return { ref: ref === "" ? null : ref, commit: null };
  }
  return { ref: null, commit: SHA.test(first) ? first : null };
}

/** Розбирає `.git/packed-refs`: рядки `"<sha> <ref>"`; `#` і `^` пропускаються. */
export function parsePackedRefs(content: string, ref: string): string | null {
  for (const raw of content.split("\n")) {
    const line = raw.trim();
    if (line === "" || line.startsWith("#") || line.startsWith("^")) continue;
    const parts = line.split(/\s+/);
    const sha = parts[0] ?? "";
    const name = parts[1] ?? "";
    if (name === ref && SHA.test(sha)) return sha;
  }
  return null;
}

export type ReadOptions = {
  /** Тека `.git` (не робоча копія). */
  gitDir: string;
  /** Читання файла; у тестах підмінюється. */
  readFile?: (path: string) => string;
};

/** Читає коміт і гілку з теки `.git`; будь-яка помилка — `unknown`. */
export function readRepoInfo({ gitDir, readFile = (path) => readFileSync(path, "utf8") }: ReadOptions): RepoInfo {
  let head: string;
  try {
    head = readFile(join(gitDir, "HEAD"));
  } catch {
    return { commit: UNKNOWN, branch: UNKNOWN };
  }

  const parsed = parseHead(head);
  const branch = parsed.ref === null ? "HEAD" : parsed.ref.replace(/^refs\/heads\//, "");
  if (parsed.commit !== null) return { commit: parsed.commit.slice(0, 7), branch };

  if (parsed.ref !== null) {
    // 1. Розпаковане посилання: .git/refs/heads/<гілка>
    try {
      const sha = readFile(join(gitDir, ...parsed.ref.split("/"))).trim();
      if (SHA.test(sha)) return { commit: sha.slice(0, 7), branch };
    } catch {
      // 2. Посилання може лежати в packed-refs — читаємо далі.
    }
    try {
      const packed = parsePackedRefs(readFile(join(gitDir, "packed-refs")), parsed.ref);
      if (packed !== null) return { commit: packed.slice(0, 7), branch };
    } catch {
      // Файла немає — це нормально для свіжого клону з розпакованими посиланнями.
    }
  }

  return { commit: UNKNOWN, branch };
}

/**
 * Тека `.git` робочої копії. У контейнері репозиторій змонтовано в `/repo`,
 * сервер працює з `/repo/apps/web`, тому `.git` лежить на два рівні вище.
 */
export function defaultGitDir(): string {
  return process.env.GIT_DIR_PATH ?? join(process.cwd(), "..", "..", ".git");
}
