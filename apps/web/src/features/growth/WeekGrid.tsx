"use client";

import * as React from "react";
import { useToast } from "@/components/ui/Toast";
import { useCheckHabit, type Habit } from "@/features/growth/api";
import { canCheck, weekCells, type WeekCell } from "@/features/growth/lib/week";
import { formatDayMonth } from "@/i18n/format";
import { useT } from "@/i18n/useT";

/*
 * Сітка тижня звички (T-142, винесена в окремий файл у T-202): відмітка
 * минулого й поточного дня в межах 30 днів, клавіатура стрілками,
 * повна назва кожної клітинки й захист від подвійного дотику.
 */

/*
 * Подвійний дотик за цей проміжок вважається однією дією: другий дотик
 * не знімає відмітку і не створює дубля (критерій T-142).
 */
const DOUBLE_TAP_MS = 400;

export function WeekGrid({
  habit,
  today,
  weekStart,
}: {
  habit: Habit;
  today: string;
  weekStart: string;
}) {
  const t = useT();
  const { toast } = useToast();
  const check = useCheckHabit();
  const cells = weekCells(weekStart, today);
  const marked = React.useMemo(() => new Set(habit.checkins_last_30 ?? []), [habit.checkins_last_30]);
  const [optimistic, setOptimistic] = React.useState<Record<string, boolean>>({});
  const lastTap = React.useRef<{ date: string; at: number }>({ date: "", at: 0 });
  const cellRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const stateOf = (date: string): boolean => optimistic[date] ?? marked.has(date);

  /* Час дотику беремо з події (event.timeStamp), а не з performance.now():
   * компонент лишається чистим, а два дотики поспіль порівнюються на одній шкалі. */
  const toggle = async (cell: WeekCell, at: number): Promise<void> => {
    if (!canCheck(cell.date, today)) return;
    if (lastTap.current.date === cell.date && at - lastTap.current.at < DOUBLE_TAP_MS) return;
    lastTap.current = { date: cell.date, at };

    const current = stateOf(cell.date);
    setOptimistic((previous) => ({ ...previous, [cell.date]: !current }));
    try {
      await check.mutateAsync({ id: habit.id, date: cell.date, done: !current });
    } catch {
      setOptimistic((previous) => ({ ...previous, [cell.date]: current }));
      toast({ title: t.habits.saveError, tone: "danger" });
    } finally {
      setOptimistic((previous) => {
        const next = { ...previous };
        delete next[cell.date];
        return next;
      });
    }
  };

  /* Стрілки рухають фокус по сітці; пробіл і Enter самі натискають кнопку. */
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const index = cellRefs.current.findIndex((cell) => cell === document.activeElement);
    if (index === -1) return;
    const back = event.key === "ArrowLeft" || event.key === "ArrowUp";
    const next = (index + (back ? -1 : 1) + cells.length) % cells.length;
    cellRefs.current[next]?.focus();
  };

  return (
    <div
      className="grid grid-cols-7 gap-1"
      role="group"
      aria-label={`${t.habits.weekGrid}: ${habit.title}`}
      onKeyDown={onKeyDown}
    >
      {cells.map((cell, index) => {
        const checked = stateOf(cell.date);
        const disabled = !canCheck(cell.date, today);
        const label = `${habit.title}, ${t.habits.weekdaysFull[cell.weekday - 1]}, ${formatDayMonth(cell.date)}, ${
          checked ? t.habits.cellDone : t.habits.cellNotDone
        }`;
        return (
          <button
            key={cell.date}
            ref={(element) => {
              cellRefs.current[index] = element;
            }}
            type="button"
            role="checkbox"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            data-testid={`habit-cell-${cell.date}`}
            onClick={(event) => void toggle(cell, event.timeStamp)}
            className={
              "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-md border text-xs " +
              (checked ? "border-accent bg-accent text-on-accent" : "border-line text-fg-secondary") +
              (disabled ? " opacity-40" : " hover:border-line-strong")
            }
          >
            <span aria-hidden="true">{t.journal.weekdays[cell.weekday - 1]}</span>
            <span className="tabular-nums">{Number(cell.date.slice(8, 10))}</span>
          </button>
        );
      })}
    </div>
  );
}
