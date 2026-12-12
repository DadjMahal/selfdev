/*
 * Збереження демо-даних між перезапусками dev-сервера (T-200).
 *
 * Увімкнено лише тоді, коли задано MOCK_PERSIST_FILE. Без змінної жодного
 * звернення до файлової системи немає: тести, CI і production працюють як раніше.
 *
 * Запис атомарний (тимчасовий файл у тій самій теці + перейменування), а всі
 * записи йдуть однією чергою, тому два швидкі запити не лишають половинчастого файла.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { clockNow } from "./clock";
import type { MockDb } from "./db";

export const PERSIST_SCHEMA = 1;

export interface PersistedState {
  schema: number;
  saved_at: string;
  db: MockDb;
}

const DB_KEYS = ["launchDay", "me", "workspaceId", "entries", "goals", "habits", "tasks", "checkins", "nextIdSeed"] as const;

/** Порожня змінна означає «вимкнено», як і її відсутність. */
export function persistPath(env: Record<string, string | undefined> = process.env): string | null {
  const value = env.MOCK_PERSIST_FILE?.trim() ?? "";
  return value === "" ? null : value;
}

function looksLikeDb(value: unknown): value is MockDb {
  if (!value || typeof value !== "object") return false;
  const db = value as Record<string, unknown>;
  for (const key of DB_KEYS) {
    if (!(key in db)) return false;
  }
  return (
    typeof db.launchDay === "string" &&
    typeof db.workspaceId === "string" &&
    typeof db.nextIdSeed === "number" &&
    Array.isArray(db.entries) &&
    Array.isArray(db.goals) &&
    Array.isArray(db.habits) &&
    Array.isArray(db.tasks) &&
    typeof db.checkins === "object" &&
    db.checkins !== null &&
    typeof db.me === "object" &&
    db.me !== null
  );
}

/** `2026-12-12T11-30-00-000Z` — придатно для імені файла. */
function stamp(at: Date): string {
  return at.toISOString().replace(/[:.]/g, "-");
}

/**
 * Читає стан із файла. Непридатний файл (зіпсований JSON, інший schema, бракує
 * полів) перейменовується на `<назва>.broken-<час>`; сервер стартує з демо-даних.
 */
export function readPersisted(path: string): MockDb | null {
  if (!existsSync(path)) return null;
  let text = "";
  try {
    text = readFileSync(path, "utf8");
  } catch (error) {
    console.warn(`[mock] cannot read ${path}: ${(error as Error).message}`);
    return null;
  }

  const quarantine = () => {
    const broken = `${path}.broken-${stamp(clockNow())}`;
    try {
      renameSync(path, broken);
      console.warn(`[mock] state file is not usable, moved to ${broken}`);
    } catch (error) {
      console.warn(`[mock] state file is not usable and cannot be moved: ${(error as Error).message}`);
    }
    return null;
  };

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return quarantine();
  }

  if (!parsed || typeof parsed !== "object") return quarantine();
  const state = parsed as Partial<PersistedState>;
  if (state.schema !== PERSIST_SCHEMA || !looksLikeDb(state.db)) return quarantine();
  return state.db;
}

/* Один запис за раз: ланцюжок промісів, тому файли не переплітаються. */
let queue: Promise<void> = Promise.resolve();

/** Атомарний запис: тимчасовий файл у тій самій теці, потім перейменування. */
export function writePersisted(path: string, db: MockDb): Promise<void> {
  const state: PersistedState = { schema: PERSIST_SCHEMA, saved_at: clockNow().toISOString(), db };

  queue = queue.then(() => {
    try {
      mkdirSync(dirname(path), { recursive: true });
      const temporary = `${path}.tmp-${process.pid}`;
      writeFileSync(temporary, JSON.stringify(state), "utf8");
      renameSync(temporary, path);
    } catch (error) {
      console.warn(`[mock] cannot save state: ${(error as Error).message}`);
    }
  });

  return queue;
}

/**
 * Записує стан після запиту, який змінив дані. `GET` і відповіді 4xx+ нічого
 * не пишуть; демо-стани віддають 500, тому теж не потрапляють у файл.
 */
export function persistAfterWrite(method: string, status: number, db: MockDb): void {
  const path = persistPath();
  if (!path) return;
  if (method === "GET" || status >= 400) return;
  void writePersisted(path, db);
}

/** Демо-дані для файла стану: використовується скиданням (T-201). */
export function persistReset(db: MockDb): void {
  const path = persistPath();
  if (!path) return;
  void writePersisted(path, db);
}
