import { describe, expect, it } from "vitest";
import { parseInline, parseMarkdown, plainText } from "@/lib/markdown";

describe("Markdown (T-114)", () => {
  it("розбирає заголовки, списки, цитати й абзаци", () => {
    const blocks = parseMarkdown("# Заголовок\n\nТекст\n- пункт\n- другий\n> цитата");
    expect(blocks.map((block) => block.type)).toEqual(["heading", "paragraph", "list", "quote"]);
    const list = blocks[2];
    expect(list?.type === "list" && list.items.length).toBe(2);
  });

  it("розбирає жирний, курсив і код", () => {
    expect(parseInline("**жирний** і *курсив* та `код`")).toEqual([
      { type: "bold", text: "жирний" },
      { type: "text", text: " і " },
      { type: "italic", text: "курсив" },
      { type: "text", text: " та " },
      { type: "code", text: "код" },
    ]);
  });

  it("сирий HTML лишається текстом, а не розміткою", () => {
    const blocks = parseMarkdown("<script>alert(1)</script>");
    expect(blocks[0]?.type).toBe("paragraph");
    const inlines = blocks[0]?.type === "paragraph" ? blocks[0].inlines : [];
    expect(inlines[0]).toEqual({ type: "text", text: "<script>alert(1)</script>" });
  });

  it("plainText прибирає розмітку й обрізає", () => {
    expect(plainText("# Заголовок\n\n**Текст**")).toBe("Заголовок Текст");
    expect(plainText("а".repeat(50), 10)).toHaveLength(10);
  });
});
