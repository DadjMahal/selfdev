/**
 * Мінімальний Markdown без залежностей (T-114).
 *
 * Власний розбір замість бібліотеки: потрібні лише заголовки, жирний, курсив, списки,
 * цитати й код, а рендер іде масивами блоків — без `dangerouslySetInnerHTML`, тому сирий
 * HTML у тексті ніколи не виконується.
 */
export type Inline = { type: "text" | "bold" | "italic" | "code"; text: string };

export type Block =
  | { type: "heading"; level: 1 | 2 | 3; inlines: Inline[] }
  | { type: "paragraph"; inlines: Inline[] }
  | { type: "quote"; inlines: Inline[] }
  | { type: "list"; items: Inline[][] };

const INLINE = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;

export function parseInline(text: string): Inline[] {
  const parts = text.split(INLINE).filter((part) => part.length > 0);
  return parts.map((part) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return { type: "bold", text: part.slice(2, -2) } as Inline;
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return { type: "italic", text: part.slice(1, -1) } as Inline;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return { type: "code", text: part.slice(1, -1) } as Inline;
    }
    return { type: "text", text: part } as Inline;
  });
}

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let list: Inline[][] | null = null;

  const flushList = () => {
    if (list) {
      blocks.push({ type: "list", items: list });
      list = null;
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line.trim() === "") {
      flushList();
      continue;
    }

    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      flushList();
      const level = Math.min(Math.max(heading[1]?.length ?? 1, 1), 3) as 1 | 2 | 3;
      blocks.push({ type: "heading", level, inlines: parseInline(heading[2] ?? "") });
      continue;
    }

    const item = /^[-*]\s+(.*)$/.exec(line);
    if (item) {
      list = list ?? [];
      list.push(parseInline(item[1] ?? ""));
      continue;
    }

    const quote = /^>\s?(.*)$/.exec(line);
    if (quote) {
      flushList();
      blocks.push({ type: "quote", inlines: parseInline(quote[1] ?? "") });
      continue;
    }

    flushList();
    blocks.push({ type: "paragraph", inlines: parseInline(line) });
  }

  flushList();
  return blocks;
}

/** Перший рядок без розмітки — для картки у стрічці. */
export function plainText(source: string, limit = 160): string {
  const text = source
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_`>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
}
