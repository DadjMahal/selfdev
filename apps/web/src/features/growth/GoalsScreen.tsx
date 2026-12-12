"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { PageHeader, SectionHeading } from "@/components/patterns/PageHeader";
import { EmptyState, ErrorState } from "@/components/patterns/States";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/Dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { Skeleton } from "@/components/ui/Skeleton";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import { GrowthNav } from "@/features/growth/GrowthNav";
import { GoalForm } from "@/features/growth/GoalForm";
import { useDeleteGoal, useGoals, useUpdateGoal, type Goal } from "@/features/growth/api";
import { goalDateLabel, groupByHorizon, stepsLabel } from "@/features/growth/lib/goals";
import { formatDayMonth } from "@/i18n/format";
import { useTodayDate } from "@/lib/use-today";
import { useT } from "@/i18n/useT";

/*
 * Цілі (T-143): фільтр статусу в адресі, групи «Довгі» й «Короткі»,
 * картка зі кроками, датою і сферою, меню статусів і одна форма на
 * створення та редагування. Типовий фільтр — активні.
 */

const STATUSES = ["active", "paused", "achieved", "dropped"] as const;
type Status = (typeof STATUSES)[number];

function isStatus(value: string | null): value is Status {
  return value !== null && (STATUSES as readonly string[]).includes(value);
}

function GoalCard({
  goal,
  today,
  onEdit,
}: {
  goal: Goal;
  today: string;
  onEdit: (goal: Goal) => void;
}) {
  const t = useT();
  const update = useUpdateGoal();
  const remove = useDeleteGoal();
  const [confirm, setConfirm] = React.useState<"delete" | "achieved" | null>(null);

  const done = goal.milestones.filter((milestone) => milestone.done).length;
  const date = goalDateLabel(
    goal.target_date,
    today,
    { until: t.goals.until, past: t.goals.past },
    formatDayMonth,
  );

  const setStatus = (status: Status) => update.mutate({ id: goal.id, patch: { status } });

  return (
    <Card className="flex flex-col gap-2" data-testid={`goal-card-${goal.id}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <Link href={`/growth/goals/${goal.id}`} className="font-display text-lg text-fg">
            {goal.title}
          </Link>
          {goal.why ? <p className="text-sm text-fg-secondary">{goal.why}</p> : null}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" aria-label={`${t.goals.menuLabel}: ${goal.title}`}>
              <MoreHorizontal aria-hidden="true" className="size-4" strokeWidth={1.5} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => onEdit(goal)}>{t.common.edit}</DropdownMenuItem>
            {goal.status === "active" ? (
              <>
                <DropdownMenuItem onSelect={() => setStatus("paused")}>{t.goals.pause}</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setConfirm("achieved")}>{t.goals.achieve}</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setStatus("dropped")}>{t.goals.drop}</DropdownMenuItem>
              </>
            ) : (
              <DropdownMenuItem onSelect={() => setStatus("active")}>{t.goals.resume}</DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setConfirm("delete")} className="text-danger">
              {t.common.delete}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-fg-secondary">
        <span data-testid={`goal-steps-${goal.id}`}>{stepsLabel(done, goal.milestones.length, { of: t.goals.of, steps: t.goals.stepsWord })}</span>
        {date ? <span>{date}</span> : null}
        {goal.area ? <Badge tone="neutral">{goal.area}</Badge> : null}
      </div>

      <Dialog open={confirm !== null} onOpenChange={(open) => (open ? undefined : setConfirm(null))}>
        <DialogContent>
          <DialogTitle>
            {confirm === "delete" ? t.goals.deleteConfirmTitle : t.goals.achievedConfirmTitle}
          </DialogTitle>
          <DialogDescription>
            {confirm === "delete" ? t.goals.deleteConfirmText : t.goals.achievedConfirmText}
          </DialogDescription>
          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setConfirm(null)}>
              {t.common.cancel}
            </Button>
            <Button
              variant={confirm === "delete" ? "danger" : "primary"}
              size="sm"
              loading={remove.isPending || update.isPending}
              onClick={() => {
                if (confirm === "delete") {
                  void remove.mutateAsync(goal.id).then(() => setConfirm(null)).catch(() => undefined);
                  return;
                }
                setStatus("achieved");
                setConfirm(null);
              }}
            >
              {confirm === "delete" ? t.common.delete : t.goals.achieve}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export function GoalsScreen() {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const raw = params.get("status");
  const status: Status = isStatus(raw) ? raw : "active";
  const goals = useGoals({ status });
  const today = useTodayDate();
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Goal | null>(null);

  const list = goals.data?.data ?? [];
  const groups = groupByHorizon(list);

  const statusNames: Record<Status, string> = {
    active: t.goals.active,
    paused: t.goals.paused,
    achieved: t.goals.achieved,
    dropped: t.goals.dropped,
  };

  const chooseStatus = (next: Status) => {
    const search = new URLSearchParams(params.toString());
    if (next === "active") search.delete("status");
    else search.set("status", next);
    const query = search.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const openForm = (goal: Goal | null) => {
    setEditing(goal);
    setFormOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <SetPageTitle title={t.growth.title} />
      <PageHeader
        title={t.growth.title}
        description={t.growth.subtitle}
        actions={
          <Button size="sm" onClick={() => openForm(null)}>
            {t.growth.addGoal}
          </Button>
        }
      >
        <GrowthNav current="/growth" />
      </PageHeader>

      <div className="flex flex-wrap gap-2" role="group" aria-label={t.goals.filterLabel}>
        {STATUSES.map((value) => (
          <Button
            key={value}
            size="sm"
            variant={value === status ? "primary" : "ghost"}
            aria-pressed={value === status}
            onClick={() => chooseStatus(value)}
          >
            {statusNames[value]}
          </Button>
        ))}
      </div>

      {goals.isLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : goals.isError ? (
        <ErrorState
          title={t.growth.title}
          description={t.growth.error}
          onRetry={() => void goals.refetch()}
        />
      ) : list.length === 0 ? (
        <EmptyState title={t.goals.empty} description={t.goals.emptyHint} />
      ) : (
        <div className="flex flex-col gap-6">
          {groups.long.length > 0 ? (
            <section className="flex flex-col gap-3" aria-labelledby="goals-long">
              <SectionHeading id="goals-long" title={t.growth.longGoals} level={2} />
              <ul className="grid gap-3 sm:grid-cols-2">
                {groups.long.map((goal) => (
                  <li key={goal.id}>
                    <GoalCard goal={goal} today={today} onEdit={openForm} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {groups.short.length > 0 ? (
            <section className="flex flex-col gap-3" aria-labelledby="goals-short">
              <SectionHeading id="goals-short" title={t.growth.shortGoals} level={2} />
              <ul className="grid gap-3 sm:grid-cols-2">
                {groups.short.map((goal) => (
                  <li key={goal.id}>
                    <GoalCard goal={goal} today={today} onEdit={openForm} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}

      {formOpen ? (
        <GoalForm
          key={editing?.id ?? "new"}
          goal={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
        />
      ) : null}
    </div>
  );
}
