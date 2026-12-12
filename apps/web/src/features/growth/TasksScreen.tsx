"use client";

import * as React from "react";
import { PageHeader, SectionHeading } from "@/components/patterns/PageHeader";
import { EmptyState, ErrorState } from "@/components/patterns/States";
import { QuickAddRow, RoundCheck } from "@/components/patterns/F1";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import { GrowthNav } from "@/features/growth/GrowthNav";
import { TaskCard } from "@/features/growth/TaskCard";
import { useCreateTask, useGoals, useTasks, useUpdateTask, type Task } from "@/features/growth/api";
import { groupTasks } from "@/features/growth/lib/groups";
import { DONE_PAGE, doneSlice, dueLabel, hasMoreDone, priorityOf } from "@/features/growth/lib/tasks";
import { endOfWeek } from "@/lib/dates";
import { formatDayMonth } from "@/i18n/format";
import { useTodayDate } from "@/lib/use-today";
import { useT } from "@/i18n/useT";

/*
 * Завдання (T-144): групи «Сьогодні» / «Цього тижня» / «Пізніше» зі швидким
 * додаванням у кожній, рядок із терміном, пріоритетом цифрою і ціллю,
 * картка завдання з перенесенням і видаленням зі «Скасувати», згорнута
 * група «Виконано» порціями по 20 і клавіші N, стрілки, Enter, пробіл.
 */

type GroupKey = "today" | "week" | "later";

export function TasksScreen() {
  const t = useT();
  const { toast } = useToast();
  const tasks = useTasks();
  const goals = useGoals();
  const create = useCreateTask();
  const update = useUpdateTask();
  const today = useTodayDate();
  const [optimistic, setOptimistic] = React.useState<Record<string, boolean>>({});
  const [doneShown, setDoneShown] = React.useState(DONE_PAGE);
  const [doneOpen, setDoneOpen] = React.useState(false);
  const [openId, setOpenId] = React.useState<string | null>(null);
  const container = React.useRef<HTMLDivElement>(null);

  const list = tasks.data?.data ?? [];
  const groups = groupTasks(list, today);
  const goalTitles = new Map((goals.data?.data ?? []).map((goal) => [goal.id, goal.title]));

  const isDone = (task: Task) => optimistic[task.id] ?? task.status === "done";

  const toggle = (task: Task) => {
    const current = isDone(task);
    setOptimistic((previous) => ({ ...previous, [task.id]: !current }));
    update.mutate(
      { id: task.id, patch: { status: current ? "todo" : "done" } },
      {
        onError: () => {
          setOptimistic((previous) => ({ ...previous, [task.id]: current }));
          toast({ title: t.tasks.toggleError, tone: "danger" });
        },
        onSettled: () => {
          setOptimistic((previous) => {
            const next = { ...previous };
            delete next[task.id];
            return next;
          });
        },
      },
    );
  };

  /* Клавіші діють лише поза полем введення (критерій T-119) і слухають
   * документ: інакше натиснуте на сторінці до фокуса в списку не доходило. */
  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement;
    const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable;
    if (typing) return;

    const rows = Array.from(
      container.current?.querySelectorAll<HTMLElement>("[data-task-row]") ?? [],
    );

    if (event.key === "n" || event.key === "N") {
      event.preventDefault();
      container.current?.querySelector<HTMLInputElement>("input")?.focus();
      return;
    }

    /* Кнопка сама обробляє пробіл і Enter — інакше дія повторилась би двічі. */
    if (target.tagName === "BUTTON" && (event.key === " " || event.key === "Enter")) return;

    const index = rows.findIndex((row) => row === document.activeElement || row.contains(document.activeElement));
    if (index === -1) return;

    const id = rows[index]?.dataset.taskRow ?? "";
    const task = list.find((item) => item.id === id);
    if (!task) return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      const next = rows[(index + delta + rows.length) % rows.length];
      next?.focus();
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      setOpenId(task.id);
      return;
    }
    if (event.key === " ") {
      event.preventDefault();
      toggle(task);
    }
  };

  React.useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  });

  const row = (task: Task) => {
    const done = isDone(task);
    const goal = task.goal_id ? goalTitles.get(task.goal_id) : null;
    return (
      <li key={task.id} className="flex items-center gap-2 border-b border-line py-1 last:border-b-0">
        <RoundCheck checked={done} label={task.title} onToggle={() => toggle(task)} />
        <div
          data-task-row={task.id}
          data-testid={`task-row-${task.id}`}
          tabIndex={0}
          role="group"
          aria-label={task.title}
          className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          onClick={() => setOpenId(task.id)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              setOpenId(task.id);
            }
          }}
        >
          <span className={done ? "text-sm text-fg-muted line-through" : "text-sm text-fg"}>
            {task.title}
          </span>
          <span className="text-xs text-fg-secondary">
            {dueLabel(task.due_date, today, { today: t.tasks.dueToday, tomorrow: t.tasks.dueTomorrow, none: t.tasks.dueNone }, formatDayMonth)}
          </span>
          <Badge
            tone={priorityOf(task.priority) === 1 ? "warning" : "neutral"}
            aria-label={`${t.growth.priority} ${priorityOf(task.priority)}`}
          >
            {priorityOf(task.priority)}
          </Badge>
          {goal ? <span className="text-xs text-fg-muted">{goal}</span> : null}
        </div>
      </li>
    );
  };

  const groupCard = (key: GroupKey, title: string, items: Task[], due: string | null) => (
    <Card className="flex flex-col gap-2" data-testid={`tasks-group-${key}`}>
      <SectionHeading id={`tasks-${key}`} title={title} level={2} />
      <QuickAddRow
        placeholder={t.tasks.namePlaceholder}
        submitLabel={t.tasks.add}
        onSubmit={(value) => create.mutate({ title: value, due_date: due })}
      />
      {items.length === 0 ? (
        <p className="text-xs text-fg-secondary">{t.tasks.groupEmpty}</p>
      ) : (
        <ul className="flex flex-col">{items.map(row)}</ul>
      )}
    </Card>
  );

  const doneList = groups.done;
  const shown = doneSlice(doneList, doneShown);
  const openTask = openId ? (list.find((task) => task.id === openId) ?? null) : null;

  return (
    <div className="flex flex-col gap-6">
      <SetPageTitle title={t.tasks.title} />
      <PageHeader title={t.tasks.title} description={t.growth.subtitle}>
        <GrowthNav current="/growth/tasks" />
      </PageHeader>

      <p className="text-xs text-fg-secondary" data-testid="tasks-hint">
        {t.tasks.keysHint}
      </p>

      {tasks.isLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : tasks.isError ? (
        <ErrorState title={t.tasks.title} description={t.tasks.error} onRetry={() => void tasks.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState title={t.tasks.empty} description={t.tasks.emptyHint} />
      ) : (
        <div ref={container} className="flex flex-col gap-4 lg:grid lg:grid-cols-2">
          {groupCard("today", t.tasks.today, groups.today, today)}
          {groupCard("week", t.tasks.week, groups.week, endOfWeek(today))}
          {groupCard("later", t.tasks.later, groups.later, null)}

          <Card className="flex flex-col gap-2 lg:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <SectionHeading id="tasks-done" title={`${t.tasks.done} · ${doneList.length}`} level={2} />
              <Button size="sm" variant="ghost" aria-expanded={doneOpen} onClick={() => setDoneOpen(!doneOpen)}>
                {doneOpen ? t.tasks.hideDone : t.tasks.showDone}
              </Button>
            </div>
            {doneOpen ? (
              <>
                {shown.length === 0 ? (
                  <p className="text-xs text-fg-secondary">{t.tasks.groupEmpty}</p>
                ) : (
                  <ul className="flex flex-col">{shown.map(row)}</ul>
                )}
                {hasMoreDone(doneList, doneShown) ? (
                  <Button size="sm" variant="secondary" onClick={() => setDoneShown(doneShown + DONE_PAGE)}>
                    {t.tasks.showMore}
                  </Button>
                ) : null}
              </>
            ) : null}
          </Card>
        </div>
      )}

      {openTask ? (
        <TaskCard key={openTask.id} task={openTask} today={today} onClose={() => setOpenId(null)} />
      ) : null}
    </div>
  );
}
