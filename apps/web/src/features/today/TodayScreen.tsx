"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Bot, PenLine, Plus } from "lucide-react";
import type { components } from "@/contracts/api";
import { useToday, type TodaySummary } from "@/features/today/api";
import { useInbox } from "@/lib/inbox/api";
import { useMe } from "@/features/me/api";
import {
  useCheckHabit,
  useCreateHabit,
  useCreateTask,
  useUpdateTask,
} from "@/features/growth/api";
import { useCreateEntry } from "@/features/journal/api";
import { reflectionQuestion } from "@/lib/reflection";
import { ErrorState } from "@/components/patterns/States";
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

/** Сім кружків тижня звички: відмічені дні — золоті, сьогодні — з обведенням. */
function WeekDots({ habit, date }: { habit: Habit; date: string }) {
  const t = useT();
  const today = new Date(`${date}T00:00:00Z`).getUTCDay();
  const monday = (today + 6) % 7;
  return (
    <span className="ms-week" aria-hidden="true">
      {t.journal.weekdays.map((label, index) => {
        const offset = index - monday;
        const day = new Date(`${date}T00:00:00Z`);
        day.setUTCDate(day.getUTCDate() + offset);
        const iso = day.toISOString().slice(0, 10);
        const done = habit.checkins_last_30.includes(iso);
        return (
          <i key={label} className={`${done ? "on" : ""}${offset === 0 ? " today" : ""}`.trim()}>
            {label.slice(0, 1).toUpperCase()}
          </i>
        );
      })}
    </span>
  );
}

export function TodayScreen() {
  const router = useRouter();
  const t = useT();
  const { data, isLoading, isError, refetch } = useToday();
  const { data: me } = useMe();
  const openInbox = useInbox({ status: "open" }).data?.meta.total ?? 0;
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

  const doneTasks = data.tasks.filter((task) => task.status === "done").length;
  const habitsDone = data.habits.filter((habit) => habit.checkins_last_30.includes(data.date)).length;
  const ringShare = data.tasks.length === 0 ? 0 : Math.round((doneTasks / data.tasks.length) * 100);

  return (
    <div className="ms-stack">
      <SetPageTitle title={t.today.title} />
      <header className="ms-hero">
        <p className="ms-eyebrow">
          {weekdayLabel(data.date, t.journal.weekdayFull)}, {formatDayMonth(data.date)}
          {evening ? ` · ${t.today.eveningLabel}` : ""}
        </p>
        <div className="ms-hero-row">
          <h1 className="ms-title">
            {t.today.greeting}, {me?.name ?? t.shell.demoAccount}
          </h1>
          <div className="ms-inline">
            <Button size="md" variant="secondary" onClick={openCapture}>
              <PenLine aria-hidden="true" className="size-4" strokeWidth={1.5} />
              {t.shell.quickCapture}
            </Button>
            <Button size="md" asChild>
              <Link href="/journal/new">
                <Plus aria-hidden="true" className="size-4" strokeWidth={1.5} />
                {t.journal.newEntry}
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {openInbox > 0 ? (
        <Card variant="quiet">
          <div className="ms-spread">
            <p className="ms-text">
              {t.inbox.onToday} {openInbox} — {t.inbox.onTodayAction}
            </p>
            <Button size="sm" variant="secondary" asChild>
              <Link href="/inbox">{t.inbox.title}</Link>
            </Button>
          </div>
        </Card>
      ) : null}

      {isEmptyDay && !skippedOnboarding ? (
        <Card variant="quiet" data-onboarding="">
          <p className="ms-h2">{t.today.onboarding.title}</p>
          <p className="ms-small">{t.today.onboarding.hint}</p>
          <ul className="ms-list">
            {(
              [
                ["intent", t.today.onboarding.intent],
                ["habit", t.today.onboarding.habit],
                ["entry", t.today.onboarding.entry],
              ] as ["intent" | "habit" | "entry", string][]
            ).map(([kind, label], index) => (
              <li key={kind} className="ms-row">
                <span className="ms-row-body">
                  <span className="ms-row-title">
                    {index + 1}. {label}
                  </span>
                </span>
                <Button size="sm" variant="ghost" onClick={() => void startOnboarding(kind)}>
                  {t.common.add}
                </Button>
              </li>
            ))}
          </ul>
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

      <div className="ms-grid ms-split">
        <div className="ms-stack">
          <section aria-labelledby="today-intent">
            {intention && !editingIntent ? (
              <Card variant="hero">
                <h2 className="ms-eyebrow" id="today-intent">
                  {evening ? t.today.intentEvening : t.today.intentTitle}
                </h2>
                <p className="ms-quote">«{intention.body_md}»</p>
                <div className="ms-spread">
                  <p className="ms-small">{t.today.intentHint}</p>
                  {evening ? (
                    <Button variant="secondary" size="md" asChild>
                      <Link
                        href={`/journal/new?kind=reflection&prompt=${encodeURIComponent(t.today.intentQuestion)}&quote=${encodeURIComponent(intention.body_md)}`}
                      >
                        {t.today.intentQuestion}
                        <ArrowUpRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
                      </Link>
                    </Button>
                  ) : (
                    <Button size="md" variant="ghost" onClick={() => setEditingIntent(true)}>
                      {t.common.edit}
                    </Button>
                  )}
                </div>
              </Card>
            ) : (
              <Card>
                <h2 className="ms-h2" id="today-intent">
                  {evening ? t.today.intentEvening : t.today.intentTitle}
                </h2>
                <label htmlFor="intent-input" className="ms-small">
                  {t.today.intentPlaceholder}
                </label>
                <textarea
                  id="intent-input"
                  value={intentDraft}
                  onChange={(event) => setIntentDraft(event.target.value.slice(0, 280))}
                  rows={2}
                  className="w-full rounded-md border border-line-control bg-base p-3 text-base text-fg"
                />
                <div className="ms-spread">
                  <span className="ms-small tabular-nums">{intentDraft.length}/280</span>
                  <Button size="md" onClick={() => void saveIntention()} loading={createEntry.isPending}>
                    {t.common.save}
                  </Button>
                </div>
              </Card>
            )}
          </section>

          <section aria-labelledby="today-tasks">
            <Card>
              <div className="ms-card-head">
                <h2 className="ms-h2" id="today-tasks">
                  {t.today.tasksTitle}
                  <small className="ms-small"> · {t.today.doneCount.replace("{count}", String(doneTasks))}</small>
                </h2>
                <Link href="/growth/tasks" className="ms-btn ms-btn--ghost">
                  {t.common.all}
                </Link>
              </div>
              {data.tasks.length === 0 ? (
                <p className="ms-small">{t.tasks.empty}</p>
              ) : (
                <ul className="ms-list">
                  {data.tasks.map((task) => (
                    <li key={task.id} className="ms-row">
                      <RoundCheck
                        checked={task.status === "done"}
                        label={`${t.common.done}: ${task.title}`}
                        onToggle={() => void toggleTask(task.id, task.status !== "done")}
                      />
                      <span className="ms-row-body">
                        <span className={`ms-row-title${task.status === "done" ? " is-done" : ""}`}>
                          {task.title}
                        </span>
                        {task.due_date ? (
                          <span className="ms-row-meta">{formatDayMonth(task.due_date)}</span>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <QuickAddRow
                placeholder={t.today.addTaskPlaceholder}
                submitLabel={t.common.add}
                onSubmit={(title) =>
                  void createTask.mutateAsync({ title, due_date: data.date, status: "todo" })
                }
              />
            </Card>
          </section>

          <section aria-labelledby="today-habits">
            <Card>
              <div className="ms-card-head">
                <h2 className="ms-h2" id="today-habits">
                  {t.today.habitsTitle}
                </h2>
                <Link href="/growth/habits" className="ms-btn ms-btn--ghost">
                  {t.common.all}
                </Link>
              </div>
              {data.habits.length === 0 ? (
                <p className="ms-small">{t.habits.emptyHint}</p>
              ) : (
                <ul className="ms-list">
                  {data.habits.map((habit) => {
                    const done = habit.checkins_last_30.includes(data.date);
                    return (
                      <li key={habit.id} className="ms-row">
                        <RoundCheck
                          checked={done}
                          label={`${habit.title}: ${done ? t.common.done : t.common.add}`}
                          onToggle={() => void toggleHabit(habit)}
                        />
                        <span className="ms-row-body">
                          <span className="ms-row-title">{habit.title}</span>
                          <span className="ms-row-meta">
                            {habit.cadence === "weekly"
                              ? t.habits.timesOfWeek.replace("{done}", String(habit.times_per_period))
                              : `${t.habits.streakShort} ${habit.current_streak}`}
                          </span>
                        </span>
                        <WeekDots habit={habit} date={data.date} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </section>
        </div>

        <div className="ms-stack">
          <Card>
            <div className="ms-inline" style={{ gap: "var(--ms-space-4)", flexWrap: "nowrap" }}>
              <span
                className="ms-ring"
                style={{ "--v": ringShare } as React.CSSProperties}
                role="img"
                aria-label={`${doneTasks} ${t.map.readyOf} ${data.tasks.length}`}
              >
                <span>
                  {doneTasks}/{data.tasks.length}
                </span>
              </span>
              <div className="ms-stack ms-stack--tight">
                <h2 className="ms-h2">{t.today.summaryTitle}</h2>
                <p className="ms-small">{t.today.summaryHint}</p>
              </div>
            </div>
            <div className="ms-grid ms-cols-2">
              <div className="ms-stat">
                <span className="ms-num">
                  {habitsDone} {t.map.readyOf} {data.habits.length}
                </span>
                <span className="ms-small">{t.today.habitsTitle}</span>
              </div>
              <div className="ms-stat">
                <span className="ms-num">{data.upcoming.length}</span>
                <span className="ms-small">{t.today.upcomingTitle}</span>
              </div>
            </div>
          </Card>

          <Card>
            <div className="ms-card-head">
              <h2 className="ms-h2" id="today-prompt">
                {t.today.promptTitle}
              </h2>
            </div>
            <p className="ms-text">
              {data.journal_prompt ?? reflectionQuestion(data.date, t.journal.reflectionQuestions)}
            </p>
            <Button variant="secondary" size="md" asChild>
              <Link
                href={`/journal/new?kind=reflection&prompt=${encodeURIComponent(data.journal_prompt ?? reflectionQuestion(data.date, t.journal.reflectionQuestions))}&date=${data.date}`}
              >
                {t.journal.newEntry}
                <ArrowUpRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
              </Link>
            </Button>
          </Card>

          <Card>
            <div className="ms-card-head">
              <h2 className="ms-h2" id="today-goals">
                {t.today.goalsTitle}
              </h2>
              <Link href="/growth" className="ms-btn ms-btn--ghost">
                {t.common.all}
              </Link>
            </div>
            {data.goals.length === 0 ? (
              <p className="ms-small">{t.goals.emptyHint}</p>
            ) : (
              <div className="ms-stack ms-stack--tight">
                {data.goals.map((goal) => (
                  <Link key={goal.id} href={`/growth/goals/${goal.id}`} className="ms-stack ms-stack--tight">
                    <span className="ms-spread">
                      <span className="ms-row-title">{goal.title}</span>
                      <span className="ms-small tabular-nums">{Math.round(goal.progress * 100)}%</span>
                    </span>
                    <ProgressBar
                      value={goal.progress}
                      label={goal.title}
                      caption={`${Math.round(goal.progress * 100)}%`}
                    />
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <section aria-labelledby="today-upcoming">
            <Card>
              <div className="ms-card-head">
                <h2 className="ms-h2" id="today-upcoming">
                  {t.today.upcomingTitle}
                </h2>
              </div>
              {data.upcoming.length === 0 ? (
                <p className="ms-small">{t.today.upcomingEmpty}</p>
              ) : (
                <ul className="ms-list">
                  {data.upcoming.map((item, index) => {
                    const ref = item.ref as { label?: string; route?: string } | undefined;
                    const title = item.title ?? ref?.label ?? "";
                    return (
                      <li key={`${item.at}-${index}`} className="ms-row">
                        <span className="ms-row-body">
                          <span className="ms-row-title">
                            {ref?.route ? <Link href={toRoute(ref.route)}>{title}</Link> : title}
                          </span>
                          <span className="ms-row-meta">{formatDayMonth(item.at.slice(0, 10))}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </section>

          <section aria-labelledby="today-ai">
            {showAi && data.recommendations.length > 0 ? (
              <Card variant="ai">
                <div className="ms-card-head">
                  <h2 className="ms-h2" id="today-ai">
                    <Badge tone="violet">
                      <Bot aria-hidden="true" className="size-3" strokeWidth={1.5} />
                      {t.today.aiTitle}
                    </Badge>
                  </h2>
                  <Button size="sm" variant="ghost" onClick={() => setShowAi(false)}>
                    {t.today.hideAi}
                  </Button>
                </div>
                {data.recommendations.map((item) => (
                  <div key={item.id} className="ms-stack ms-stack--tight">
                    <p className="ms-text">{item.text}</p>
                    <p className="ms-why">
                      {t.today.aiWhy}: {item.reason}
                    </p>
                    <div className="ms-inline">
                      {item.refs.map((ref) => (
                        <Link key={`${ref.type}-${ref.id}`} href={toRoute(ref.route)} className="ms-chip">
                          {ref.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </Card>
            ) : (
              <Card variant="ai">
                <div className="ms-card-head">
                  <h2 className="ms-h2" id="today-ai">
                    {t.today.aiTitle}
                  </h2>
                  <Button size="sm" variant="ghost" onClick={() => setShowAi((value) => !value)}>
                    {showAi ? t.today.hideAi : t.today.showAi}
                  </Button>
                </div>
                <p className="ms-small">{t.today.aiEmpty}</p>
              </Card>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
