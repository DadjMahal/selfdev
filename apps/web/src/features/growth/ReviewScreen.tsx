"use client";

import * as React from "react";
import { PageHeader, SectionHeading } from "@/components/patterns/PageHeader";
import { FormField, SubNav } from "@/components/patterns/F1";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import { useHabits, useTasks, useCreateTask } from "@/features/growth/api";
import { emptyAnswers, focusItems, reviewBody, reviewTitle, type ReviewAnswers } from "@/features/growth/lib/review";
import { useTodayDate } from "@/lib/use-today";
import { addDays, endOfWeek, startOfWeek } from "@/lib/dates";
import { useMutation, useQuery } from "@tanstack/react-query";

import { createJournalEntry, fetchJournalSummary } from "@/lib/journal-client";
import { useT } from "@/i18n/useT";

const DRAFT_PREFIX = "ms-review-draft";

function readDraft(week: string): ReviewAnswers {
  try {
    const raw = window.localStorage.getItem(`${DRAFT_PREFIX}:${week}`);
    return raw ? (JSON.parse(raw) as ReviewAnswers) : emptyAnswers;
  } catch {
    return emptyAnswers;
  }
}

/** Тижневий огляд у три кроки (T-120). */
export function ReviewScreen() {
  const t = useT();
  const { toast } = useToast();
  const today = { date: useTodayDate() };
  const tasks = useTasks();
  const habits = useHabits();
  const createEntry = useMutation({ mutationFn: createJournalEntry });
  const createTask = useCreateTask();
  const [offset, setOffset] = React.useState(0);

  const day = today?.date ?? null;
  const from = day ? addDays(startOfWeek(day), offset * 7) : null;
  const to = from ? endOfWeek(from) : null;
  const summary = useQuery({
    queryKey: ["journal-summary", from ?? "", to ?? ""] as const,
    enabled: Boolean(from && to),
    queryFn: () => fetchJournalSummary(from ?? "", to ?? ""),
  });
  const summaryData = summary.data;

  const [answers, setAnswers] = React.useState<ReviewAnswers>(() =>
    from ? readDraft(from) : emptyAnswers,
  );

  const update = (patch: Partial<ReviewAnswers>) => {
    setAnswers((previous) => {
      const next = { ...previous, ...patch };
      if (from) window.localStorage.setItem(`${DRAFT_PREFIX}:${from}`, JSON.stringify(next));
      return next;
    });
  };

  const finish = async () => {
    if (!from || !to || !day) return;
    try {
      await createEntry.mutateAsync({
        title: reviewTitle(from, to, t.review.prefix),
        body_md: reviewBody(answers, { worked: t.review.step1, change: t.review.step2, focus: t.review.step3 }),
        kind: "reflection",
        entry_date: to,
        tags: [t.review.tagged],
        visibility: "private",
        ai_access: "none",
      });
      const nextWeek = addDays(from, 7);
      for (const item of focusItems(answers)) {
        await createTask.mutateAsync({ title: item, due_date: nextWeek });
      }
      window.localStorage.removeItem(`${DRAFT_PREFIX}:${from}`);
      toast({ title: t.review.saved, tone: "success" });
    } catch {
      toast({ title: t.review.error, tone: "danger" });
    }
  };

  const doneTasks = (tasks.data?.data ?? []).filter(
    (task) => task.status === "done" && task.due_date && from && to && task.due_date >= from && task.due_date <= to,
  ).length;
  const habitChecks = (habits.data ?? []).reduce(
    (sum, habit) => sum + (habit.checkins_last_30 ?? []).filter((date) => from && to && date >= from && date <= to).length,
    0,
  );

  return (
    <div className="flex flex-col gap-6">
      <SetPageTitle title={t.review.title} />
      <PageHeader title={t.review.title} description={t.growth.subtitle}>
        <SubNav
          label={t.growth.title}
          current="/growth/review"
          items={[
            { href: "/growth", label: t.growth.goals },
            { href: "/growth/habits", label: t.growth.habits },
            { href: "/growth/tasks", label: t.growth.tasks },
            { href: "/growth/review", label: t.growth.review },
          ]}
        />
      </PageHeader>

      <div className="flex gap-2">
        {[0, -1].map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={offset === value}
            onClick={() => {
              setOffset(value);
              const week = day ? addDays(startOfWeek(day), value * 7) : null;
              setAnswers(week ? readDraft(week) : emptyAnswers);
            }}
            className={
              offset === value
                ? "rounded-md bg-accent px-3 py-2 text-sm text-on-accent"
                : "rounded-md border border-line-strong px-3 py-2 text-sm text-fg"
            }
          >
            {value === 0 ? t.review.current : t.review.previous}
          </button>
        ))}
      </div>

      {!day || summary.isLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : (
        <Card className="flex flex-col gap-2">
          <SectionHeading title={t.review.numbers} level={2} />
          <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-fg-muted">{t.review.tasksDone}</dt>
              <dd className="font-display text-xl text-fg">{doneTasks}</dd>
            </div>
            <div>
              <dt className="text-fg-muted">{t.review.habitsDone}</dt>
              <dd className="font-display text-xl text-fg">{habitChecks}</dd>
            </div>
            <div>
              <dt className="text-fg-muted">{t.review.entries}</dt>
              <dd className="font-display text-xl text-fg">{summaryData?.entries_count ?? 0}</dd>
            </div>
            <div>
              <dt className="text-fg-muted">{t.review.mood}</dt>
              <dd className="font-display text-xl text-fg">
                {summaryData?.mood_avg === null || summaryData?.mood_avg === undefined
                  ? "—"
                  : summaryData.mood_avg.toFixed(1)}
              </dd>
            </div>
          </dl>
        </Card>
      )}

      <FormField label={t.review.step1} htmlFor="review-worked">
        <Textarea
          id="review-worked"
          value={answers.worked}
          onChange={(event) => update({ worked: event.target.value })}
          rows={3}
        />
      </FormField>

      <FormField label={t.review.step2} htmlFor="review-change">
        <Textarea
          id="review-change"
          value={answers.change}
          onChange={(event) => update({ change: event.target.value })}
          rows={3}
        />
      </FormField>

      <Card className="flex flex-col gap-2">
        <SectionHeading title={t.review.step3} level={2} />
        <p className="text-xs text-fg-muted">{t.review.focusHint}</p>
        {(answers.focus.length > 0 ? answers.focus : [""]).map((item, index) => (
          <Input
            key={index}
            value={item}
            aria-label={`${t.review.step3} ${index + 1}`}
            onChange={(event) => {
              const next = [...(answers.focus.length > 0 ? answers.focus : [""])];
              next[index] = event.target.value;
              update({ focus: next });
            }}
          />
        ))}
        {answers.focus.length < 3 ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => update({ focus: [...answers.focus, ""] })}
          >
            {t.review.addFocus}
          </Button>
        ) : null}
      </Card>

      <div className="flex justify-end">
        <Button onClick={() => void finish()} disabled={createEntry.isPending}>
          {t.review.finish}
        </Button>
      </div>
    </div>
  );
}
