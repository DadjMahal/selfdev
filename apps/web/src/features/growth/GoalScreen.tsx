"use client";

import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import { ErrorState } from "@/components/patterns/States";
import { ProgressBar, QuickAddRow, RoundCheck } from "@/components/patterns/F1";
import { PageHeader, SectionHeading } from "@/components/patterns/PageHeader";
import { GrowthNav } from "@/features/growth/GrowthNav";
import { goalDateLabel } from "@/features/growth/lib/goals";
import {
  useCreateTask,
  useGoal,
  useHabits,
  useTasks,
  useUpdateGoal,
  useUpdateHabit,
  type Goal,
} from "@/features/growth/api";
import { queryKeys } from "@/lib/api/keys";
import { formatDayMonth } from "@/lib/dates";
import { useTodayDate } from "@/lib/use-today";
import { useT } from "@/i18n/useT";

const STATUS_TONE = {
  active: "accent",
  paused: "warning",
  achieved: "success",
  dropped: "neutral",
} as const;

/** Сторінка цілі (T-117, T-143): статус, кроки з датами, звички й завдання. */
export function GoalScreen({ goalId }: { goalId: string }) {
  const t = useT();
  const { toast } = useToast();
  const client = useQueryClient();
  const goal = useGoal(goalId);
  const update = useUpdateGoal();
  const updateHabit = useUpdateHabit();
  const tasks = useTasks({ goal_id: goalId });
  const habits = useHabits({ goal_id: goalId });
  const allHabits = useHabits();
  const createTask = useCreateTask();
  const today = useTodayDate();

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
  const linked = habits.data ?? [];
  const free = (allHabits.data ?? []).filter(
    (habit) => !linked.some((item) => item.id === habit.id),
  );
  const statusName = {
    active: t.goals.statusActive,
    paused: t.goals.statusPaused,
    achieved: t.goals.statusAchieved,
    dropped: t.goals.statusDropped,
  }[data.status];
  const date = goalDateLabel(
    data.target_date,
    today,
    { until: t.goals.until, past: t.goals.past },
    formatDayMonth,
  );

  return (
    <div className="flex flex-col gap-6">
      <SetPageTitle title={data.title} />
      <PageHeader
        title={data.title}
        description={data.why ?? undefined}
        actions={
          <Button asChild variant="ghost" size="sm">
            <Link href="/growth">{t.goals.backToGoals}</Link>
          </Button>
        }
      >
        <GrowthNav current="/growth" />
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2 text-sm text-fg-secondary">
        <Badge tone={STATUS_TONE[data.status]} data-testid="goal-status">
          {statusName}
        </Badge>
        {date ? <span>{date}</span> : null}
        {data.area ? <span>{data.area}</span> : null}
      </div>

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
              {milestone.due_date ? (
                <span className="text-xs text-fg-muted">{formatDayMonth(milestone.due_date)}</span>
              ) : null}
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
          {linked.map((habit) => (
            <li key={habit.id} className="text-sm text-fg-secondary">
              {habit.title}
            </li>
          ))}
        </ul>
        {free.length > 0 ? (
          <div className="flex flex-col gap-1">
            <span className="text-xs text-fg-secondary">{t.goals.linkHabitHint}</span>
            <Select
              value=""
              onValueChange={(habitId) =>
                updateHabit.mutate({ id: habitId, patch: { goal_id: goalId } })
              }
            >
              <SelectTrigger aria-label={t.goals.linkHabit}>
                <SelectValue placeholder={t.goals.linkHabit} />
              </SelectTrigger>
              <SelectContent>
                {free.map((habit) => (
                  <SelectItem key={habit.id} value={habit.id}>
                    {habit.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : linked.length === 0 ? (
          <p className="text-xs text-fg-secondary">{t.goals.noFreeHabits}</p>
        ) : null}
      </Card>
    </div>
  );
}
