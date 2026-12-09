import { describe, expect, it } from "vitest";

import { appendPage } from "@/features/journal/lib/pages";

const page = (ids: string[], cursor: string | null = null) => ({
  data: ids.map((id) => ({ id })),
  meta: { next_cursor: cursor, total: ids.length },
});

describe("склеювання сторінок стрічки (T-136, I-07)", () => {
  it("додає другу сторінку в кінець", () => {
    const result = appendPage(page(["a", "b"]).data, page(["c"]));
    expect(result.map((item) => item.id)).toEqual(["a", "b", "c"]);
  });

  it("не дублює записи, які вже показані", () => {
    const result = appendPage(page(["a", "b"]).data, page(["b", "c"]));
    expect(result.map((item) => item.id)).toEqual(["a", "b", "c"]);
  });

  it("порожня наступна сторінка не змінює стрічку", () => {
    const result = appendPage(page(["a"]).data, page([]));
    expect(result.map((item) => item.id)).toEqual(["a"]);
  });
});
