/*
 * Чисті допоміжники екрана цілей (T-143): групи за горизонтом, напис
 * «3 з 5 кроків», прогрес за кроками, порядок кроків і погляд на дату.
 * Нічого не знають про React і запити — тому перевіряються юніт-тестами.
 */

export interface HorizonGoal {
  horizon: "long" | "short";
}

export interface StepLike {
  done: boolean;
}

export interface GoalGroups<T extends HorizonGoal> {
  long: T[];
  short: T[];
}

/* «Довгі» і «Короткі» окремо; порядок усередині групи не змінюємо. */
export function groupByHorizon<T extends HorizonGoal>(goals: readonly T[]): GoalGroups<T> {
  const groups: GoalGroups<T> = { long: [], short: [] };
  for (const goal of goals) {
    groups[goal.horizon === "short" ? "short" : "long"].push(goal);
  }
  return groups;
}

/* «3 з 5 кроків» — числа й слова зі словника, без заміни плейсхолдерів. */
export function stepsLabel(done: number, total: number, words: { of: string; steps: string }): string {
  return `${done} ${words.of} ${total} ${words.steps}`;
}

/* Частка виконаних кроків у відсотках; без кроків — 0. */
export function stepsProgress(steps: readonly StepLike[]): number {
  if (steps.length === 0) return 0;
  const done = steps.filter((step) => step.done).length;
  return Math.round((done / steps.length) * 100);
}

/*
 * Перемістити елемент на `delta` позицій. Межі не переходимо: перший крок
 * не їде вище першого, останній — нижче останнього. Повертає новий масив.
 */
export function moveItem<T>(items: readonly T[], index: number, delta: number): T[] {
  const next = [...items];
  const target = index + delta;
  if (index < 0 || index >= next.length || target < 0 || target >= next.length) return next;
  const moved = next[index] as T;
  next[index] = next[target] as T;
  next[target] = moved;
  return next;
}

/*
 * Дата цілі словами: «до 1 березня», а минула — «до 1 березня · минула».
 * Минула дата не стає червоною: це факт, а не провина (правило 22).
 */
export function goalDateLabel(
  targetDate: string | null | undefined,
  today: string,
  words: { until: string; past: string },
  format: (iso: string) => string,
): string | null {
  if (!targetDate) return null;
  const base = `${words.until} ${format(targetDate)}`;
  return targetDate < today ? `${base} · ${words.past}` : base;
}
