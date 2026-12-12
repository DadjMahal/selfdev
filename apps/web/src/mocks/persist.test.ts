import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createDb } from "@/mocks/db";
import { PERSIST_SCHEMA, persistAfterWrite, persistPath, readPersisted, writePersisted } from "@/mocks/persist";

/*
 * Збереження демо-даних (T-200). Усі тести працюють у власній тимчасовій теці,
 * тому не залежать від робочої копії й не лишають файлів по собі.
 */

let dir = "";

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "mock-persist-"));
});

afterEach(() => {
  delete process.env.MOCK_PERSIST_FILE;
  rmSync(dir, { recursive: true, force: true });
});

describe("стан демо-даних у файлі (T-200)", () => {
  it("запис і читання дають той самий стан", async () => {
    const file = join(dir, "nested", "db.json");
    const db = createDb();
    db.entries[0]!.title = "Перевірка";

    await writePersisted(file, db);
    const loaded = readPersisted(file);

    expect(loaded?.entries[0]?.title).toBe("Перевірка");
    expect(loaded?.entries).toHaveLength(db.entries.length);
    expect(loaded?.checkins).toEqual(db.checkins);
    const saved = JSON.parse(readFileSync(file, "utf8"));
    expect(saved.schema).toBe(PERSIST_SCHEMA);
    expect(typeof saved.saved_at).toBe("string");
  });

  it("зіпсований JSON: демо-дані й файл .broken-…", () => {
    const file = join(dir, "db.json");
    writeFileSync(file, "{ це не json", "utf8");

    expect(readPersisted(file)).toBeNull();
    expect(existsSync(file)).toBe(false);
    expect(readdirSync(dir).some((name) => name.includes(".broken-"))).toBe(true);
  });

  it("інший schema або бракує полів: теж .broken-… і демо-дані", () => {
    const file = join(dir, "db.json");
    writeFileSync(file, JSON.stringify({ schema: 99, db: { entries: [] } }), "utf8");
    expect(readPersisted(file)).toBeNull();
    expect(readdirSync(dir).some((name) => name.includes(".broken-"))).toBe(true);

    const second = join(dir, "second.json");
    writeFileSync(second, JSON.stringify({ schema: PERSIST_SCHEMA, db: { launchDay: "2026-12-12" } }), "utf8");
    expect(readPersisted(second)).toBeNull();
  });

  it("без змінної жодного файла не створюється", () => {
    delete process.env.MOCK_PERSIST_FILE;
    expect(persistPath()).toBeNull();
    persistAfterWrite("POST", 201, createDb());
    expect(readdirSync(dir)).toEqual([]);
  });

  it("порожня змінна теж вимикає збереження", () => {
    expect(persistPath({ MOCK_PERSIST_FILE: "   " })).toBeNull();
    expect(persistPath({ MOCK_PERSIST_FILE: "/tmp/x.json" })).toBe("/tmp/x.json");
  });

  it("GET не пише, а відповідь 4xx не пише", async () => {
    const file = join(dir, "db.json");
    process.env.MOCK_PERSIST_FILE = file;

    persistAfterWrite("GET", 200, createDb());
    persistAfterWrite("POST", 422, createDb());
    persistAfterWrite("PATCH", 500, createDb());
    /* Черга записів асинхронна: даємо їй шанс завершитись. */
    await Promise.resolve();
    expect(existsSync(file)).toBe(false);

    persistAfterWrite("POST", 201, createDb());
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(existsSync(file)).toBe(true);
  });
});
