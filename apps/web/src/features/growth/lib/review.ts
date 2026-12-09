import { formatRange } from "@/lib/dates";

export interface ReviewAnswers {
  worked: string;
  change: string;
  focus: string[];
}

export const emptyAnswers: ReviewAnswers = { worked: "", change: "", focus: [] };

/** Заголовок запису огляду: «Тижневий огляд · 7 – 13 грудня» (T-120). */
export function reviewTitle(from: string, to: string, prefix: string): string {
  return `${prefix} · ${formatRange(from, to)}`;
}

/**
 * Текст запису огляду збирається чистою функцією: три розділи у Markdown,
 * щоб його можна було перевірити тестами без браузера.
 */
export function reviewBody(answers: ReviewAnswers, headings: { worked: string; change: string; focus: string }): string {
  const focus = answers.focus.filter((item) => item.trim().length > 0);
  return [
    `## ${headings.worked}`,
    answers.worked.trim() || "—",
    "",
    `## ${headings.change}`,
    answers.change.trim() || "—",
    "",
    `## ${headings.focus}`,
    ...(focus.length > 0 ? focus.map((item) => `- ${item.trim()}`) : ["—"]),
  ].join("\n");
}

/** Порожні пункти фокусу прибираємо перед створенням завдань. */
export function focusItems(answers: ReviewAnswers): string[] {
  return answers.focus.map((item) => item.trim()).filter(Boolean);
}
