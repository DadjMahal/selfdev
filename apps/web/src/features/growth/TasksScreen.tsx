"use client";

import * as React from "react";
import { PageHeader } from "@/components/patterns/PageHeader";
import { EmptyState, ErrorState } from "@/components/patterns/States";
import { QuickAddRow, RoundCheck, SubNav } from "@/components/patterns/F1";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import { useCreateTask, useTasks, useUpdateTask } from "@/features/growth/api";
import { groupTasks } from "@/features/growth/lib/groups";
import { useTodayDate } from "@/lib/use-today";
import { useT } from "@/i18n/useT";

/** Завдання за групами з оптимістичною відміткою і відкатом (T-119). */
export function TasksScreen() {
  const t = useT();
  const { toast } = useToast();
  const tasks = useTasks();
  const create = useCreateTask();
  const update = useUpdateTask();
  const today = { date: useTodayDate() };
  const [optimistic, setOptimistic] = React.useState<Record<string, boolean>>({});
  const day = today?.date ?? null;

  const list = tasks.data?.data ?? [];
  const groups = day ? groupTasks(list, day) : null;
  const doneCount = list.filter((task) => task.status === "done").length;

  const toggle = async (id: string, current: boolean) => {
    setOptimistic((previous) => ({ ...previous, [id]: !current }));
    try {
      await update.mutateAsync({ id, patch: { status: current ? "open" : "done" } });
    } catch {
      setOptimistic((previous) => ({ ...previous, [id]: current }));
      toast({ title: t.tasks.toggleError, tone: "danger" });
    } finally {
      setOptimistic((previous) => {
        const next = { ...previous };
        delete next[id];
        return next;
      });
    }
  };

  const sections = groups
    ? ([
        { key: "today", title: t.tasks.today, items: groups.today },
        { key: "week", title: t.tasks.week, items: groups.week },
        { key: "later", title: t.tasks.later, items: groups.later },
        { key: "done", title: t.tasks.doneCount.replace("{count}", String(doneCount)), items: groups.done },
      ] as const)
    : [];

  return (
    <div className="flex flex-col gap-6">
      <SetPageTitle title={t.tasks.title} />
      <PageHeader title={t.tasks.title} description={t.growth.subtitle}>
        <SubNav
          label={t.growth.title}
          current="/growth/tasks"
          items={[
            { href: "/growth", label: t.growth.goals },
            { href: "/growth/habits", label: t.growth.habits },
            { href: "/growth/tasks", label: t.growth.tasks },
            { href: "/growth/review", label: t.growth.review },
          ]}
        />
      </PageHeader>

      <QuickAddRow
        placeholder={t.tasks.namePlaceholder}
        submitLabel={t.tasks.add}
        onSubmit={(value) => create.mutate({ title: value, due_date: day ?? undefined })}
      />

      {tasks.isLoading || !day ? (
        <Skeleton className="h-32 w-full" />
      ) : tasks.isError ? (
        <ErrorState title={t.tasks.title} description={t.tasks.saveError} onRetry={() => void tasks.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState title={t.tasks.empty} description={t.tasks.emptyHint} />
      ) : (
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2">
          {sections.map((section) =>
            section.items.length === 0 ? null : (
              <Card key={section.key} className="flex flex-col gap-2">
                <h2 className="font-display text-base text-fg">{section.title}</h2>
                <ul className="flex flex-col gap-1">
                  {section.items.map((task) => {
                    const done = optimistic[task.id] ?? task.status === "done";
                    return (
                      <li key={task.id} className="flex items-center gap-2 py-1">
                        <RoundCheck
                          checked={done}
                          label={task.title}
                          onToggle={() => void toggle(task.id, done)}
                        />
                        <span className={done ? "text-sm text-fg-muted line-through" : "text-sm text-fg"}>
                          {task.title}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            ),
          )}
        </div>
      )}
    </div>
  );
}
