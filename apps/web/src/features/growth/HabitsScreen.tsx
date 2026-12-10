"use client";

import * as React from "react";
import { PageHeader, SectionHeading } from "@/components/patterns/PageHeader";
import { EmptyState, ErrorState } from "@/components/patterns/States";
import { QuickAddRow, RoundCheck, SubNav } from "@/components/patterns/F1";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import { useCheckHabit, useCreateHabit, useHabits } from "@/features/growth/api";
import { isCheckedToday } from "@/features/growth/lib/streak";
import { useTodayDate } from "@/lib/use-today";
import { useT } from "@/i18n/useT";

/** Звички: відмітка за день з відкатом при помилці (T-118). */
export function HabitsScreen() {
  const t = useT();
  const { toast } = useToast();
  const habits = useHabits();
  const create = useCreateHabit();
  const check = useCheckHabit();
  const today = { date: useTodayDate() };
  const [optimistic, setOptimistic] = React.useState<Record<string, boolean>>({});
  const day = today?.date ?? null;

  const toggle = async (id: string, current: boolean) => {
    if (!day) return;
    setOptimistic((previous) => ({ ...previous, [id]: !current }));
    try {
      await check.mutateAsync({ id, date: day, done: !current });
    } catch {
      setOptimistic((previous) => ({ ...previous, [id]: current }));
      toast({ title: t.habits.saveError, tone: "danger" });
    } finally {
      setOptimistic((previous) => {
        const next = { ...previous };
        delete next[id];
        return next;
      });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <SetPageTitle title={t.habits.title} />
      <PageHeader title={t.habits.title} description={t.growth.subtitle}>
        <SubNav
          label={t.growth.title}
          current="/growth/habits"
          items={[
            { href: "/growth", label: t.growth.goals },
            { href: "/growth/habits", label: t.growth.habits },
            { href: "/growth/tasks", label: t.growth.tasks },
            { href: "/growth/review", label: t.growth.review },
          ]}
        />
      </PageHeader>

      <QuickAddRow
        placeholder={t.habits.namePlaceholder}
        submitLabel={t.habits.add}
        onSubmit={(value) => create.mutate({ title: value })}
      />

      {habits.isLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : habits.isError ? (
        <ErrorState title={t.habits.title} description={t.habits.saveError} onRetry={() => void habits.refetch()} />
      ) : (habits.data ?? []).length === 0 ? (
        <EmptyState title={t.habits.empty} description={t.habits.emptyHint} />
      ) : (
        <Card className="flex flex-col gap-2">
          <SectionHeading title={t.habits.title} level={3} />
          <ul className="flex flex-col gap-1">
            {(habits.data ?? []).map((habit) => {
              const done = optimistic[habit.id] ?? isCheckedToday(habit.checkins_last_30 ?? [], day ?? "");
              return (
                <li key={habit.id} className="flex items-center justify-between gap-2 py-1">
                  <span className="text-sm text-fg">{habit.title}</span>
                  <RoundCheck
                    checked={done}
                    label={done ? t.habits.done : t.habits.notDone}
                    onToggle={() => void toggle(habit.id, done)}
                  />
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
