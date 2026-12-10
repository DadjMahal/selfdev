"use client";

import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import { ErrorState } from "@/components/patterns/States";
import { ProgressBar, QuickAddRow, RoundCheck } from "@/components/patterns/F1";
import { PageHeader, SectionHeading } from "@/components/patterns/PageHeader";
import { useCreateTask, useGoal, useHabits, useTasks, useUpdateGoal, type Goal } from "@/features/growth/api";
import { queryKeys } from "@/lib/api/keys";
import { formatDayMonth } from "@/lib/dates";
import { useT } from "@/i18n/useT";

/** Сторінка цілі (T-117): кроки, повʼязані звички й завдання. */
export function GoalScreen({ goalId }: { goalId: string }) {
  const t = useT();
  const { toast } = useToast();
  const client = useQueryClient();
  const goal = useGoal(goalId);
  const update = useUpdateGoal();
  const tasks = useTasks({ goal_id: goalId });
  const habits = useHabits({ goal_id: goalId });
  const createTask = useCreateTask();

  const toggleMilestone = async (milestoneId: string, done: boolean) => {
    const current = goal.data;
    if (!current) return;
    const milestones = current.milestones.map((item) =>
      item.id === milestoneId ? { ...item, done } : item,
    );
    const snapshot = client.getQueryData<Goal>(queryKeys.goal(goalId));
    if (snapshot) {
      const nextProgress = milestones.length
        ? Math.round((milestones.filter((item) => item.done).length / milestones.length) * 100)
        : current.progress;
      client.setQueryData(queryKeys.goal(goalId), { ...current, milestones, progress: nextProgress });
    }
    try {
      await update.mutateAsync({ id: goalId, patch: { milestones } });
    } catch {
      if (snapshot) client.setQueryData(queryKeys.goal(goalId), snapshot);
      toast({ title: t.common.errorTitle, tone: "danger" });
    }
  };

  const addMilestone = async (title: string) => {
    const current = goal.data;
    if (!current) return;
    const milestones = [...current.milestones, { id: `local-${Date.now()}`, title, done: false }];
    await update.mutateAsync({ id: goalId, patch: { milestones } });
  };

  if (goal.isLoading) return <Skeleton className="h-48 w-full" />;

  if (goal.isError || !goal.data) {
    return (
      <ErrorState
        title={t.goals.notFound}
        description={t.goals.notFoundHint}
        onRetry={() => void goal.refetch()}
      />
    );
  }

  const data = goal.data;

  return (
    <div className="flex flex-col gap-6">
      <SetPageTitle title={data.title} />
      <PageHeader
        title={data.title}
        description={
          data.target_date ? `${t.goals.targetDate}: ${formatDayMonth(data.target_date)}` : undefined
        }
        actions={
          <Button asChild variant="ghost" size="sm">
            <Link href="/growth">{t.goals.backToGoals}</Link>
          </Button>
        }
      />

      {data.why ? (
        <Card>
          <p className="font-display text-lg leading-snug text-fg">«{data.why}»</p>
        </Card>
      ) : null}

      <ProgressBar value={data.progress} label={t.goals.progress} />

      <Card className="flex flex-col gap-2">
        <SectionHeading id="goal-milestones" title={t.growth.milestones} level={3} />
        <ul className="flex flex-col gap-1">
          {data.milestones.map((milestone) => (
            <li key={milestone.id} className="flex items-center gap-2 py-1">
              <RoundCheck
                checked={milestone.done}
                label={milestone.title}
                onToggle={() => void toggleMilestone(milestone.id, !milestone.done)}
              />
              <span className={milestone.done ? "text-sm text-fg-muted line-through" : "text-sm text-fg"}>
                {milestone.title}
              </span>
            </li>
          ))}
        </ul>
        <QuickAddRow
          placeholder={t.goals.milestonePlaceholder}
          submitLabel={t.goals.milestoneAdd}
          onSubmit={(value) => void addMilestone(value)}
        />
      </Card>

      <Card className="flex flex-col gap-2">
        <SectionHeading id="goal-tasks" title={t.goals.relatedTasks} level={3} />
        <QuickAddRow
          placeholder={t.goals.taskPlaceholder}
          submitLabel={t.goals.addTask}
          onSubmit={(value) => createTask.mutate({ title: value, goal_id: goalId })}
        />
        <ul className="flex flex-col gap-1">
          {(tasks.data?.data ?? []).map((task) => (
            <li key={task.id} className="text-sm text-fg-secondary">
              {task.title}
            </li>
          ))}
        </ul>
      </Card>

      <Card className="flex flex-col gap-2">
        <SectionHeading id="goal-habits" title={t.goals.relatedHabits} level={3} />
        <ul className="flex flex-col gap-1">
          {(habits.data ?? []).map((habit) => (
            <li key={habit.id} className="text-sm text-fg-secondary">
              {habit.title}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
