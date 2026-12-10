"use client";

import Link from "next/link";
import { PageHeader } from "@/components/patterns/PageHeader";
import { EmptyState, ErrorState } from "@/components/patterns/States";
import { ProgressBar, SubNav } from "@/components/patterns/F1";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import { useGoals } from "@/features/growth/api";
import { useT } from "@/i18n/useT";

/** Цілі: довгі й короткі, з прогресом (T-116). */
export function GoalsScreen() {
  const t = useT();
  const goals = useGoals();

  return (
    <div className="flex flex-col gap-6">
      <SetPageTitle title={t.growth.title} />
      <PageHeader title={t.growth.title} description={t.growth.subtitle}>
        <SubNav
          label={t.growth.title}
          current="/growth"
          items={[
            { href: "/growth", label: t.growth.goals },
            { href: "/growth/habits", label: t.growth.habits },
            { href: "/growth/tasks", label: t.growth.tasks },
            { href: "/growth/review", label: t.growth.review },
          ]}
        />
      </PageHeader>

      {goals.isLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : goals.isError ? (
        <ErrorState
          title={t.growth.title}
          description={t.growth.subtitle}
          onRetry={() => void goals.refetch()}
        />
      ) : (goals.data?.data.length ?? 0) === 0 ? (
        <EmptyState title={t.goals.empty} description={t.goals.emptyHint} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {(goals.data?.data ?? []).map((goal) => (
            <li key={goal.id}>
              <Card className="flex flex-col gap-2">
                <Link href={`/growth/goals/${goal.id}`} className="font-display text-lg text-fg">
                  {goal.title}
                </Link>
                <p className="text-sm text-fg-secondary">{goal.why ?? ""}</p>
                <ProgressBar value={goal.progress ?? 0} label={t.goals.progress} />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
