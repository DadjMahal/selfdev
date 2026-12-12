"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Bot, Plus } from "lucide-react";
import type { components } from "@/contracts/api";
import { useToday, type TodaySummary } from "@/features/today/api";
import { useMe } from "@/features/me/api";
import {
  useCheckHabit,
  useCreateHabit,
  useCreateTask,
  useUpdateTask,
} from "@/features/growth/api";
import { useCreateEntry } from "@/features/journal/api";
import { reflectionQuestion } from "@/lib/reflection";
import { PageHeader, SectionHeading } from "@/components/patterns/PageHeader";
import { EmptyState, ErrorState } from "@/components/patterns/States";
import { ProgressBar, QuickAddRow, RoundCheck } from "@/components/patterns/F1";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useShellUi } from "@/components/shell/ShellProvider";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import { formatDayMonth, weekday } from "@/lib/dates";

/** Підпис дня тижня без порожнього рядка: якщо раптом немає назви — лише дата. */
function weekdayLabel(date: string, names: readonly string[]): string {
  const name = names[weekday(date) - 1];
  return name ? name : formatDayMonth(date);
}
import { isEvening, nowWithMock } from "@/lib/clock";
import { toRoute } from "@/lib/routes";
import { queryKeys } from "@/lib/api/keys";
import { useT } from "@/i18n/useT";

type Habit = components["schemas"]["Habit"];

export function TodayScreen() {
  const router = useRouter();
  const t = useT();
  const { data, isLoading, isError, refetch } = useToday();
  const { data: me } = useMe();
  const { toast } = useToast();
  const { openCapture } = useShellUi();
  const queryClient = useQueryClient();

  const checkHabit = useCheckHabit();
  const updateTask = useUpdateTask();
  const createTask = useCreateTask();
  const createHabit = useCreateHabit();
  const createEntry = useCreateEntry();

  const [intentDraft, setIntentDraft] = React.useState("");
  const [editingIntent, setEditingIntent] = React.useState(false);
  const [onboardingHabit, setOnboardingHabit] = React.useState(false);
  const [showAi, setShowAi] = React.useState(true);
  const [skippedOnboarding, setSkippedOnboarding] = React.useState(
    () => typeof window !== "undefined" && window.localStorage.getItem("ms-onboarding-skipped") === "1",
  );

  const intention = data?.intention ?? null;
  const timeZone = me?.timezone ?? "Europe/Kyiv";
  const evening = React.useMemo(
    () => (data?.date ? isEvening(nowWithMock(document.cookie), timeZone) : false),
    [data?.date, timeZone],
  );

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return <ErrorState title={t.today.error} description={t.today.errorHint} onRetry={() => void refetch()} />;
  }

  const doneToday = (data.tasks ?? []).filter(
    (task) => task.status === "done" && task.completed_at?.slice(0, 10) === data.date,
  ).length;

  const isEmptyDay =
    !intention && data.habits.length === 0 && data.tasks.length === 0 && data.goals.length === 0;

  const saveIntention = async () => {
    const text = intentDraft.trim();
    if (!text) return;
    try {
      await createEntry.mutateAsync({
        body_md: text,
        entry_date: data.date,
        kind: "intention",
        visibility: "private",
        ai_access: "none",
      });
      setEditingIntent(false);
      setIntentDraft("");
      toast({ title: t.today.intentSaved, tone: "success" });
      void queryClient.invalidateQueries({ queryKey: ["today"] });
    } catch {
      toast({ title: t.common.errorTitle, description: t.today.intentError, tone: "danger" });
    }
  };

  /**
   * Оптимістична зміна з відкатом (I-12): інтерфейс змінюється одразу,
   * а якщо запис не пройшов (сценарій `error-write`), повертаємо попередній стан
   * і показуємо помилку.
   */
  const optimistic = async (apply: (current: TodaySummary) => TodaySummary, send: () => Promise<unknown>, errorText: string) => {
    const snapshot = queryClient.getQueryData<TodaySummary>(queryKeys.today(data.date));
    if (snapshot) queryClient.setQueryData(queryKeys.today(data.date), apply(snapshot));
    try {
      await send();
      void queryClient.invalidateQueries({ queryKey: queryKeys.today(data.date) });
    } catch {
      if (snapshot) queryClient.setQueryData(queryKeys.today(data.date), snapshot);
      toast({ title: t.common.errorTitle, description: errorText, tone: "danger" });
    }
  };

  const toggleHabit = async (habit: Habit) => {
    const done = !habit.checkins_last_30.includes(data.date);
    await optimistic(
      (current) => ({
        ...current,
        habits: current.habits.map((item) =>
          item.id === habit.id
            ? {
                ...item,
                checkins_last_30: done
                  ? [...item.checkins_last_30, data.date]
                  : item.checkins_last_30.filter((date) => date !== data.date),
              }
            : item,
        ),
      }),
      () => checkHabit.mutateAsync({ id: habit.id, date: data.date, done }),
      t.habits.saveError,
    );
  };

  const toggleTask = async (id: string, done: boolean) => {
    await optimistic(
      (current) => ({
        ...current,
        tasks: current.tasks.map((item) => (item.id === id ? { ...item, status: done ? "done" : "todo" } : item)),
      }),
      () => updateTask.mutateAsync({ id, patch: { status: done ? "done" : "todo" } }),
      t.tasks.saveError,
    );
  };

  /**
   * Перший запуск (T-121, I-11): людина сама вводить намір, назву звички й текст
   * першої думки. Нічого не створюється без її вводу.
   */
  const startOnboarding = (kind: "intent" | "habit" | "entry") => {
    if (kind === "intent") {
      setEditingIntent(true);
      return;
    }
    if (kind === "habit") {
      setOnboardingHabit(true);
      return;
    }
    router.push("/journal/new");
  };

  const saveOnboardingHabit = async (title: string) => {
    await createHabit.mutateAsync({ title, cadence: "daily", visibility: "private", ai_access: "none" });
    setOnboardingHabit(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <SetPageTitle title={t.today.title} />
      <PageHeader
        eyebrow={
          <span>
            {t.today.greeting}, {me?.name ?? t.shell.demoAccount}
          </span>
        }
        title={t.today.title}
        description={`${weekdayLabel(data.date, t.journal.weekdayFull)}, ${formatDayMonth(data.date)}`}
        actions={
          <Button size="sm" variant="secondary" onClick={openCapture}>
            <Plus aria-hidden="true" className="size-4" strokeWidth={1.5} />
            {t.shell.quickCapture}
          </Button>
        }
      />

      {isEmptyDay && !skippedOnboarding ? (
        <Card className="flex flex-col gap-3 border-dashed" data-onboarding="">
          <p className="font-display text-xl text-fg">{t.today.onboarding.title}</p>
          <p className="text-sm text-fg-secondary">{t.today.onboarding.hint}</p>
          <ol className="flex flex-col gap-2">
            {(
              [
                ["intent", t.today.onboarding.intent],
                ["habit", t.today.onboarding.habit],
                ["entry", t.today.onboarding.entry],
              ] as ["intent" | "habit" | "entry", string][]
            ).map(([kind, label], index) => (
              <li key={kind} className="flex items-center justify-between gap-2 rounded-md border border-line p-2">
                <span className="text-sm text-fg">
                  {index + 1}. {label}
                </span>
                <Button size="sm" variant="ghost" onClick={() => void startOnboarding(kind)}>
                  {t.common.add}
                </Button>
              </li>
            ))}
          </ol>
          {onboardingHabit ? (
            <QuickAddRow
              placeholder={t.today.onboarding.habitTitle}
              submitLabel={t.common.save}
              onSubmit={(value) => void saveOnboardingHabit(value)}
            />
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              window.localStorage.setItem("ms-onboarding-skipped", "1");
              setSkippedOnboarding(true);
            }}
          >
            {t.today.onboarding.skip}
          </Button>
        </Card>
      ) : null}

      <section aria-labelledby="today-intent" className="flex flex-col gap-2">
        <SectionHeading id="today-intent" title={evening ? t.today.intentEvening : t.today.intentTitle} />
        {intention && !editingIntent ? (
          <Card className="flex flex-col gap-2">
            <p className="font-display text-lg text-fg">{intention.body_md}</p>
            {evening ? (
              <Link
                href={`/journal/new?kind=reflection&prompt=${encodeURIComponent(t.today.intentQuestion)}&quote=${encodeURIComponent(intention.body_md)}`}
                className="inline-flex min-h-11 items-center gap-1 text-sm text-accent"
              >
                {t.today.intentQuestion}
                <ArrowUpRight aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
              </Link>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => setEditingIntent(true)}>
                {t.common.edit}
              </Button>
            )}
          </Card>
        ) : (
          <Card className="flex flex-col gap-2">
            <label htmlFor="intent-input" className="text-sm text-fg-secondary">
              {t.today.intentPlaceholder}
            </label>
            <textarea
              id="intent-input"
              value={intentDraft}
              onChange={(event) => setIntentDraft(event.target.value.slice(0, 280))}
              rows={2}
              className="w-full rounded-md border border-line bg-canvas p-3 text-base text-fg"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-fg-muted tabular-nums">{intentDraft.length}/280</span>
              <Button size="sm" onClick={() => void saveIntention()} loading={createEntry.isPending}>
                {t.common.save}
              </Button>
            </div>
          </Card>
        )}
      </section>

      <section aria-labelledby="today-habits" className="flex flex-col gap-2">
        <SectionHeading
          id="today-habits"
          title={t.today.habitsTitle}
          actions={
            <Link href="/growth/habits" className="text-sm text-accent">
              {t.common.all}
            </Link>
          }
        />
        {data.habits.length === 0 ? (
          <EmptyState title={t.habits.empty} description={t.habits.emptyHint} />
        ) : (
          <ul className="flex flex-col gap-2">
            {data.habits.map((habit) => {
              const done = habit.checkins_last_30.includes(data.date);
              return (
                <li
                  key={habit.id}
                  className="flex items-center gap-3 rounded-md border border-line bg-surface p-2"
                >
                  <RoundCheck
                    checked={done}
                    label={`${habit.title}: ${done ? t.common.done : t.common.add}`}
                    onToggle={() => void toggleHabit(habit)}
                  />
                  <span className="min-w-0 flex-1 truncate text-sm text-fg">{habit.title}</span>
                  <span className="text-xs text-fg-muted">
                    {habit.cadence === "weekly"
                      ? t.habits.timesOfWeek.replace("{done}", String(habit.times_per_period))
                      : `${t.habits.streakShort} ${habit.current_streak}`}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="today-tasks" className="flex flex-col gap-2">
        <SectionHeading
          id="today-tasks"
          title={`${t.today.tasksTitle} · ${t.today.doneCount.replace("{count}", String(doneToday))}`}
          actions={
            <Link href="/growth/tasks" className="text-sm text-accent">
              {t.common.all}
            </Link>
          }
        />
        <ul className="flex flex-col gap-1">
          {data.tasks.map((task) => (
            <li key={task.id} className="flex items-center gap-3 rounded-md border border-line p-2">
              <RoundCheck
                checked={false}
                label={`${t.common.done}: ${task.title}`}
                onToggle={() => void toggleTask(task.id, true)}
              />
              <span className="min-w-0 flex-1 truncate text-sm text-fg">{task.title}</span>
              {task.due_date && task.due_date < data.date ? (
                <span className="text-xs text-fg-muted">{formatDayMonth(task.due_date)}</span>
              ) : null}
            </li>
          ))}
        </ul>
        <QuickAddRow
          placeholder={t.today.addTaskPlaceholder}
          submitLabel={t.common.add}
          onSubmit={(title) =>
            void createTask.mutateAsync({ title, due_date: data.date, status: "todo" })
          }
        />
      </section>

      <section aria-labelledby="today-prompt" className="flex flex-col gap-2">
        <SectionHeading id="today-prompt" title={t.today.promptTitle} />
        <Card className="flex flex-col gap-2">
          <p className="text-sm text-fg">{data.journal_prompt ?? reflectionQuestion(data.date, t.journal.reflectionQuestions)}</p>
          <Link
            href={`/journal/new?kind=reflection&prompt=${encodeURIComponent(data.journal_prompt ?? reflectionQuestion(data.date, t.journal.reflectionQuestions))}&date=${data.date}`}
            className="inline-flex min-h-11 items-center gap-1 text-sm text-accent"
          >
            {t.journal.newEntry}
            <ArrowUpRight aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
          </Link>
        </Card>
      </section>

      <section aria-labelledby="today-goals" className="flex flex-col gap-2">
        <SectionHeading
          id="today-goals"
          title={t.today.goalsTitle}
          actions={
            <Link href="/growth" className="text-sm text-accent">
              {t.common.all}
            </Link>
          }
        />
        {data.goals.length === 0 ? (
          <EmptyState title={t.goals.empty} description={t.goals.emptyHint} />
        ) : (
          <ul className="flex flex-col gap-2">
            {data.goals.map((goal) => (
              <li key={goal.id}>
                <Link
                  href={`/growth/goals/${goal.id}`}
                  className="flex flex-col gap-2 rounded-md border border-line bg-surface p-3 hover:border-line-strong"
                >
                  <span className="text-sm text-fg">{goal.title}</span>
                  <ProgressBar value={goal.progress} label={t.growth.progress} caption={`${Math.round(goal.progress * 100)}%`} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="today-upcoming" className="flex flex-col gap-2">
        <SectionHeading id="today-upcoming" title={t.today.upcomingTitle} />
        <ul className="flex flex-col gap-1">
          {data.upcoming.map((item, index) => {
            const ref = item.ref as { label?: string; route?: string } | undefined;
            const title = item.title ?? ref?.label ?? "";
            return (
              <li key={`${item.at}-${index}`} className="rounded-md border border-line p-2 text-sm">
                {ref?.route ? (
                  <Link href={toRoute(ref.route)} className="text-accent">
                    {title}
                  </Link>
                ) : (
                  <span className="text-fg">{title}</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="today-ai" className="flex flex-col gap-2">
        <SectionHeading
          id="today-ai"
          title={t.today.aiTitle}
          actions={
            <Button size="sm" variant="ghost" onClick={() => setShowAi((value) => !value)}>
              {showAi ? t.today.hideAi : t.today.showAi}
            </Button>
          }
        />
        {showAi && data.recommendations.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {data.recommendations.map((item) => (
            <li key={item.id} className="rounded-md border border-line bg-surface p-3">
              <p className="text-sm text-fg">{item.text}</p>
              <details className="mt-1">
                <summary className="cursor-pointer text-xs text-fg-secondary">{t.today.aiWhy}</summary>
                <p className="mt-1 text-xs text-fg-secondary">{item.reason}</p>
              </details>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tone="violet">
                  <Bot aria-hidden="true" className="size-3" strokeWidth={1.5} />
                  {item.agent ?? "ai"}
                </Badge>
                {item.refs.map((ref) => (
                  <Link key={`${ref.type}-${ref.id}`} href={toRoute(ref.route)} className="text-xs text-accent">
                    {ref.label}
                  </Link>
                ))}
              </div>
            </li>
          ))}
        </ul>
        ) : null}
      </section>
    </div>
  );
}
