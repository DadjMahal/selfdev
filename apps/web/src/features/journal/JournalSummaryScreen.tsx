"use client";

import * as React from "react";
import Link from "next/link";
import { PageHeader, SectionHeading } from "@/components/patterns/PageHeader";
import { EmptyState, ErrorState } from "@/components/patterns/States";
import { PeriodSwitcher, SubNav } from "@/components/patterns/F1";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import { MoodChart } from "@/features/journal/MoodChart";
import { useJournalSummary } from "@/features/journal/api";
import {
  changeOf,
  chartPoints,
  moodChangeOf,
  periodRange,
  previousRange,
  rangeLength,
  shiftAnchor,
  type Change,
  type SummaryPeriod,
} from "@/features/journal/lib/summary";
import { useTodayDate } from "@/lib/use-today";
import { addDays, formatDayMonth, formatRange } from "@/lib/dates";
import { countLabel } from "@/i18n/format";
import { useT } from "@/i18n/useT";

/*
 * Підсумки щоденника (T-145): тиждень, місяць або свій період із кроками
 * «назад/вперед», порівняння з попереднім періодом другим запитом, числа,
 * графік настрою власним SVG із текстовою альтернативою, смуга днів,
 * найчастіші теги з переходом у стрічку, розподіл за видами й AI-блок.
 */

const PERIODS: SummaryPeriod[] = ["week", "month", "custom"];

/*
 * Один рядок порівняння (T-203): число попереднього періоду й зміна словами.
 * Без червоного й зеленого — зміна не є оцінкою.
 */
function ComparisonLine({
  label,
  previous,
  text,
}: {
  label: string;
  previous: string;
  text: string;
}) {
  return (
    <div className="flex flex-wrap justify-between gap-x-3 text-sm text-fg-secondary">
      <span className="text-fg-muted">{label}</span>
      <span>
        {previous} · {text}
      </span>
    </div>
  );
}

export function JournalSummaryScreen() {
  const t = useT();
  const today = useTodayDate();
  const [period, setPeriod] = React.useState<SummaryPeriod>("week");
  const [anchor, setAnchor] = React.useState<string | null>(null);
  const [custom, setCustom] = React.useState<{ from: string; to: string } | null>(null);

  const day = anchor ?? today;
  const range = periodRange(period, day, custom ?? undefined);
  const before = previousRange(range);
  const summary = useJournalSummary(range.from, range.to);
  const previous = useJournalSummary(before.from, before.to);

  const goPrev = () => setAnchor(shiftAnchor(period, day, -1));
  const goNext = () => setAnchor(shiftAnchor(period, day, 1));

  const data = summary.data;
  const days = data
    ? Array.from({ length: rangeLength(range) }, (_, index) => addDays(range.from, index))
    : [];
  const points = data ? chartPoints(data.mood_by_day, range, { width: 320, height: 120 }) : [];
  const prevEntries = previous.data?.entries_count ?? 0;
  const prevWords = previous.data?.words_count ?? 0;
  const moodChange = moodChangeOf(data?.mood_avg ?? null, previous.data?.mood_avg ?? null);
  const wordsLabel = (amount: number) => countLabel(Math.round(amount), t.journal.wordsForms);
  const directionWord = (change: Change, up: string, down: string) =>
    change.direction === "same" ? t.journal.compareSame : `${change.amount} ${change.direction === "up" ? up : down}`;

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

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label={t.journal.summary}>
          {PERIODS.map((value) => (
            <Button
              key={value}
              size="sm"
              variant={period === value ? "primary" : "ghost"}
              aria-pressed={period === value}
              onClick={() => setPeriod(value)}
            >
              {value === "week" ? t.journal.week : value === "month" ? t.journal.month : t.journal.custom}
            </Button>
          ))}
        </div>
        <PeriodSwitcher
          label={formatRange(range.from, range.to)}
          onPrev={goPrev}
          onNext={goNext}
          nextDisabled={range.to >= (today ?? range.to)}
        />
      </div>

      {period === "custom" ? (
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm text-fg">
            {t.journal.periodCustomFrom}
            <Input
              type="date"
              aria-label={t.journal.periodCustomFrom}
              value={custom?.from ?? range.from}
              onChange={(event) =>
                setCustom({ from: event.target.value, to: custom?.to ?? range.to })
              }
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-fg">
            {t.journal.periodCustomTo}
            <Input
              type="date"
              aria-label={t.journal.periodCustomTo}
              value={custom?.to ?? range.to}
              onChange={(event) =>
                setCustom({ from: custom?.from ?? range.from, to: event.target.value })
              }
            />
          </label>
        </div>
      ) : null}

      {summary.isLoading || !today ? (
        <Skeleton className="h-40 w-full" />
      ) : summary.isError ? (
        <ErrorState
          title={t.journal.error}
          description={t.journal.emptyHint}
          onRetry={() => void summary.refetch()}
        />
      ) : !data || data.entries_count === 0 ? (
        <EmptyState title={t.journal.empty} description={t.journal.noEntriesInPeriod} />
      ) : (
        <div className="flex flex-col gap-4" data-testid="summary-period" data-period={`${range.from}/${range.to}`}>
          <div className="grid gap-3 sm:grid-cols-4">
            <Card>
              <p className="text-sm text-fg-muted">{t.journal.entriesCount}</p>
              <p className="font-display text-2xl text-fg" data-testid="summary-entries">
                {data.entries_count}
              </p>
            </Card>
            <Card>
              <p className="text-sm text-fg-muted">{t.journal.words}</p>
              <p className="font-display text-2xl text-fg">{data.words_count}</p>
            </Card>
            <Card>
              <p className="text-sm text-fg-muted">{t.journal.daysWithEntries}</p>
              <p className="font-display text-2xl text-fg">
                {data.days_with_entries.length} {t.journal.ofDays} {rangeLength(range)}
              </p>
            </Card>
            <Card>
              <p className="text-sm text-fg-muted">{t.journal.averageMood}</p>
              <p className="font-display text-2xl text-fg">
                {data.mood_avg === null ? "—" : data.mood_avg.toFixed(1)}
              </p>
            </Card>
          </div>

          <Card className="flex flex-col gap-1" data-testid="summary-compare">
            <p className="text-sm text-fg">{t.journal.compareLabel}</p>
            {prevEntries === 0 ? (
              <p className="text-sm text-fg-secondary">{t.journal.compareEmpty}</p>
            ) : (
              <>
                <ComparisonLine
                  label={t.journal.compareEntries}
                  previous={`${prevEntries} ${t.journal.entriesCount}`}
                  text={directionWord(
                    changeOf(data.entries_count, prevEntries),
                    t.journal.compareMore,
                    t.journal.compareLess,
                  )}
                />
                <ComparisonLine
                  label={t.journal.compareWords}
                  previous={`${prevWords} ${wordsLabel(prevWords)}`}
                  text={directionWord(
                    changeOf(data.words_count, prevWords),
                    `${wordsLabel(changeOf(data.words_count, prevWords).amount)} ${t.journal.compareMore}`,
                    `${wordsLabel(changeOf(data.words_count, prevWords).amount)} ${t.journal.compareLess}`,
                  )}
                />
                {moodChange ? (
                  <ComparisonLine
                    label={t.journal.compareMood}
                    previous={
                      previous.data?.mood_avg === null || previous.data?.mood_avg === undefined
                        ? "—"
                        : previous.data.mood_avg.toFixed(1)
                    }
                    text={
                      moodChange.direction === "same"
                        ? t.journal.compareSame
                        : `${moodChange.amount.toFixed(1)} ${
                            moodChange.direction === "up" ? t.journal.compareHigher : t.journal.compareLower
                          }`
                    }
                  />
                ) : null}
              </>
            )}
          </Card>

          <Card className="flex flex-col gap-2">
            <SectionHeading title={t.journal.moodChartLabel} level={3} />
            {points.length === 0 ? (
              <p className="text-sm text-fg-secondary">{t.journal.noMood}</p>
            ) : (
              <>
                <MoodChart
                  points={points}
                  label={`${t.journal.moodChartLabel}: ${formatRange(range.from, range.to)}`}
                />
                <details className="text-sm text-fg-secondary">
                  <summary className="cursor-pointer">{t.journal.chartTable}</summary>
                  <table className="mt-2 w-full text-left">
                    <caption className="sr-only">
                      {t.journal.moodChartLabel}, {formatRange(range.from, range.to)}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">{t.journal.chartDate}</th>
                        <th scope="col">{t.journal.chartMood}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {points.map((point) => (
                        <tr key={point.date}>
                          <td>{formatDayMonth(point.date)}</td>
                          <td>{point.mood.toFixed(1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              </>
            )}
          </Card>

          <Card className="flex flex-col gap-2">
            <SectionHeading title={t.journal.daysStrip} level={3} />
            <div className="flex flex-wrap gap-1" role="list">
              {days.map((date) => {
                const count = data.days_with_entries.find((item) => item.date === date)?.count ?? 0;
                return (
                  <span
                    key={date}
                    role="listitem"
                    title={`${formatDayMonth(date)}: ${countLabel(count, t.journal.daysForms)}`}
                    className={
                      "inline-flex size-8 items-center justify-center rounded-sm border text-xs " +
                      (count > 0
                        ? "border-accent bg-accent text-on-accent"
                        : "border-line text-fg-muted")
                    }
                  >
                    {Number(date.slice(8, 10))}
                  </span>
                );
              })}
            </div>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2">
            <Card className="flex flex-col gap-2">
              <SectionHeading title={t.journal.topTags} level={3} />
              <ul className="flex flex-wrap gap-2">
                {data.top_tags.map((tag) => (
                  <li key={tag.tag}>
                    <Link
                      href={`/journal?tag=${encodeURIComponent(tag.tag)}`}
                      className="inline-flex rounded-md border border-line px-2 py-1 text-sm text-fg-secondary hover:border-line-strong"
                    >
                      #{tag.tag} · {tag.count}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="flex flex-col gap-2">
              <SectionHeading title={t.journal.byKind} level={3} />
              <ul className="flex flex-col gap-1">
                {data.kinds.map((item) => (
                  <li key={item.kind} className="flex justify-between text-sm text-fg-secondary">
                    <span>{t.journal.kindsLabels[item.kind] ?? item.kind}</span>
                    <span>{item.count}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <Card className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <SectionHeading title={t.journal.aiSummary} level={3} />
              <Badge tone="moon">{t.common.demo}</Badge>
            </div>
            <p className="text-sm text-fg-secondary">{t.journal.aiBody}</p>
            <p className="text-xs text-fg-muted">
              {t.journal.aiSees
                .replace("{visible}", String(data.ai_visible_count))
                .replace("{total}", String(data.entries_count))}
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
