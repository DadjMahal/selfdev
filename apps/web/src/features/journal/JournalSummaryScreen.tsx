"use client";

import * as React from "react";
import { SubNav } from "@/components/patterns/F1";
import { PageHeader, SectionHeading } from "@/components/patterns/PageHeader";
import { EmptyState, ErrorState } from "@/components/patterns/States";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import { useJournalSummary } from "@/features/journal/api";
import { useTodayDate } from "@/lib/use-today";
import { endOfMonth, endOfWeek, startOfMonth, startOfWeek } from "@/lib/dates";
import { useT } from "@/i18n/useT";

type Period = "week" | "month";

/** Підсумки щоденника за тиждень або місяць (T-115). */
export function JournalSummaryScreen() {
  const t = useT();
  const today = { date: useTodayDate() };
  const [period, setPeriod] = React.useState<Period>("week");

  const day = today?.date ?? null;
  const from = day ? (period === "week" ? startOfWeek(day) : startOfMonth(day)) : null;
  const to = day ? (period === "week" ? endOfWeek(day) : endOfMonth(day)) : null;
  const summary = useJournalSummary(from, to);

  return (
    <div className="flex flex-col gap-6">
      <SetPageTitle title={t.journal.summary} />
      <PageHeader title={t.journal.summary} description={t.journal.subtitle}>
        <SubNav
          label={t.journal.title}
          current="/journal/summary"
          items={[
            { href: "/journal", label: t.journal.feed },
            { href: "/journal/summary", label: t.journal.summary },
          ]}
        />
      </PageHeader>

      <div className="flex gap-2">
        {(["week", "month"] as Period[]).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={period === value}
            onClick={() => setPeriod(value)}
            className={
              period === value
                ? "rounded-md bg-accent px-3 py-2 text-sm text-on-accent"
                : "rounded-md border border-line-strong px-3 py-2 text-sm text-fg"
            }
          >
            {value === "week" ? t.journal.week : t.journal.month}
          </button>
        ))}
      </div>

      {summary.isLoading || !from ? (
        <Skeleton className="h-40 w-full" />
      ) : summary.isError ? (
        <ErrorState
          title={t.journal.error}
          description={t.journal.emptyHint}
          onRetry={() => void summary.refetch()}
        />
      ) : !summary.data || summary.data.entries_count === 0 ? (
        <EmptyState title={t.journal.empty} description={t.journal.noEntriesInPeriod} />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Card>
              <p className="text-sm text-fg-muted">{t.journal.daysWithEntries}</p>
              <p className="font-display text-2xl text-fg">{summary.data.days_with_entries.length}</p>
            </Card>
            <Card>
              <p className="text-sm text-fg-muted">{t.journal.averageMood}</p>
              <p className="font-display text-2xl text-fg">
                {summary.data.mood_avg === null ? "—" : summary.data.mood_avg.toFixed(1)}
              </p>
            </Card>
            <Card>
              <p className="text-sm text-fg-muted">{t.journal.entriesCount}</p>
              <p className="font-display text-2xl text-fg">{summary.data.entries_count}</p>
            </Card>
          </div>

          <Card className="flex flex-col gap-2">
            <SectionHeading title={t.journal.topTags} level={3} />
            <ul className="flex flex-wrap gap-2">
              {summary.data.top_tags.map((tag) => (
                <li key={tag.tag} className="rounded-md border border-line px-2 py-1 text-sm text-fg-secondary">
                  #{tag.tag} · {tag.count}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="flex flex-col gap-2">
            <SectionHeading title={t.journal.byKind} level={3} />
            <ul className="flex flex-col gap-1">
              {summary.data.kinds.map((item) => (
                <li key={item.kind} className="flex justify-between text-sm text-fg-secondary">
                  <span>{t.journal.kindsLabels[item.kind] ?? item.kind}</span>
                  <span>{item.count}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <p className="text-sm text-fg-muted">
              {t.journal.aiSees
                .replace("{visible}", String(summary.data.ai_visible_count))
                .replace("{total}", String(summary.data.entries_count))}
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
