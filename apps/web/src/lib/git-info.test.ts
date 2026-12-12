import { describe, expect, it } from "vitest";
import { parseHead, parsePackedRefs, readRepoInfo, UNKNOWN } from "@/lib/git-info";

const SHA = "9f2c41ab7d3e5b6081ccc1f2aa77d0e19b0f4c33";

/** Підмінює читання файла: мапа «шлях → вміст», відсутній ключ — помилка. */
function reader(files: Record<string, string>): (path: string) => string {
  return (path) => {
    const value = files[path];
    if (value === undefined) throw new Error("ENOENT");
    return value;
  };
}

describe("розбір .git/HEAD (T-140)", () => {
  it("HEAD з посиланням повертає ref без коміта", () => {
    expect(parseHead("ref: refs/heads/sprint-01/self-world\n")).toEqual({
      ref: "refs/heads/sprint-01/self-world",
      commit: null,
    });
  });

  it("від'єднаний HEAD повертає сам SHA", () => {
    expect(parseHead(`${SHA}\n`)).toEqual({ ref: null, commit: SHA });
  });

  it("порожній або зіпсований HEAD не дає ні ref, ні коміта", () => {
    expect(parseHead("")).toEqual({ ref: null, commit: null });
    expect(parseHead("\n\n")).toEqual({ ref: null, commit: null });
    expect(parseHead("не-sha\n")).toEqual({ ref: null, commit: null });
  });
});

describe("розбір packed-refs (T-140)", () => {
  const packed = [
    "# pack-refs with: peeled fully-peeled sorted",
    `${SHA} refs/heads/sprint-01/self-world`,
    "^1b2c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e",
    "",
  ].join("\n");

  it("знаходить потрібне посилання", () => {
    expect(parsePackedRefs(packed, "refs/heads/sprint-01/self-world")).toBe(SHA);
  });

  it("не плутає рядки коментарів і peeled-рядки з посиланнями", () => {
    expect(parsePackedRefs(packed, "refs/heads/#")).toBeNull();
    expect(parsePackedRefs(packed, "refs/heads/^1b2c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e")).toBeNull();
  });

  it("чуже посилання повертає null", () => {
    expect(parsePackedRefs(packed, "refs/heads/main")).toBeNull();
  });
});

describe("читання мітки з теки .git (T-140)", () => {
  const ref = "refs/heads/sprint-01/self-world";

  it("розпаковане посилання: .git/refs/heads/<гілка>", () => {
    const info = readRepoInfo({
      gitDir: "/repo/.git",
      readFile: reader({
        "/repo/.git/HEAD": `ref: ${ref}\n`,
        "/repo/.git/refs/heads/sprint-01/self-world": `${SHA}\n`,
      }),
    });
    expect(info).toEqual({ commit: SHA.slice(0, 7), branch: "sprint-01/self-world" });
  });

  it("посилання лише в packed-refs", () => {
    const info = readRepoInfo({
      gitDir: "/repo/.git",
      readFile: reader({
        "/repo/.git/HEAD": `ref: ${ref}\n`,
        "/repo/.git/packed-refs": `${SHA} ${ref}\n`,
      }),
    });
    expect(info).toEqual({ commit: SHA.slice(0, 7), branch: "sprint-01/self-world" });
  });

  it("від'єднаний HEAD: коміт є, гілки немає", () => {
    const info = readRepoInfo({
      gitDir: "/repo/.git",
      readFile: reader({ "/repo/.git/HEAD": `${SHA}\n` }),
    });
    expect(info).toEqual({ commit: SHA.slice(0, 7), branch: "HEAD" });
  });

  it("теки .git немає — обидва значення unknown без помилки", () => {
    const info = readRepoInfo({ gitDir: "/nema/.git", readFile: reader({}) });
    expect(info).toEqual({ commit: UNKNOWN, branch: UNKNOWN });
  });

  it("HEAD є, але посилання ніде не знайдено — коміт unknown, гілка відома", () => {
    const info = readRepoInfo({
      gitDir: "/repo/.git",
      readFile: reader({ "/repo/.git/HEAD": `ref: ${ref}\n` }),
    });
    expect(info).toEqual({ commit: UNKNOWN, branch: "sprint-01/self-world" });
  });
});
