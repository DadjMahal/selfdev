"use client";

import * as React from "react";
import { MoreHorizontal } from "lucide-react";
import { PageHeader, SectionHeading } from "@/components/patterns/PageHeader";
import { EmptyState, ErrorState } from "@/components/patterns/States";
import {
  FormField,
  PrivacyPanel,
  SubNav,
  type AiAccess,
  type Visibility,
} from "@/components/patterns/F1";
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
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { Input } from "@/components/ui/Input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { Switch } from "@/components/ui/Toggle";
import { useToast } from "@/components/ui/Toast";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import {
  useCheckHabit,
  useCreateHabit,
  useDeleteHabit,
  useGoals,
  useHabits,
  useUpdateHabit,
  type Habit,
} from "@/features/growth/api";
import { canCheck, rhythmLabel, weekCells, type WeekCell } from "@/features/growth/lib/week";
import { addDays } from "@/lib/dates";
import { countLabel, formatDayMonth } from "@/i18n/format";
import { useTodayDate } from "@/lib/use-today";
import { useT } from "@/i18n/useT";

/*
 * Подвійний дотик за цей проміжок вважається однією дією: другий дотик
 * не знімає відмітку і не створює дубля (критерій T-142).
 */
const DOUBLE_TAP_MS = 400;

function rhythm(cadence: Habit["cadence"], times: number | undefined, t: ReturnType<typeof useT>): string {
  return rhythmLabel(cadence, times ?? 1, {
    daily: t.habits.rhythmDaily,
    perWeek: t.habits.rhythmPerWeek,
    times: t.habits.timesForms,
  });
}

function streakForms(cadence: Habit["cadence"], t: ReturnType<typeof useT>) {
  return cadence === "weekly" ? t.habits.weekForms : t.habits.daysForms;
}

/* Сітка тижня пн–нд: відмітка минулого й поточного дня, клавіатура, подвійний дотик. */
function WeekGrid({ habit, today }: { habit: Habit; today: string }) {
  const t = useT();
  const { toast } = useToast();
  const check = useCheckHabit();
  const cells = weekCells(today);
  const marked = React.useMemo(() => new Set(habit.checkins_last_30 ?? []), [habit.checkins_last_30]);
  const [optimistic, setOptimistic] = React.useState<Record<string, boolean>>({});
  const lastTap = React.useRef<{ date: string; at: number }>({ date: "", at: 0 });
  const cellRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const stateOf = (date: string): boolean => optimistic[date] ?? marked.has(date);

  /* Час дотику беремо з події (event.timeStamp), а не з performance.now():
   * компонент лишається чистим, а два дотики поспіль порівнюються на одній шкалі. */
  const toggle = async (cell: WeekCell, at: number): Promise<void> => {
    if (!canCheck(cell.date, today)) return;
    if (lastTap.current.date === cell.date && at - lastTap.current.at < DOUBLE_TAP_MS) return;
    lastTap.current = { date: cell.date, at };

    const current = stateOf(cell.date);
    setOptimistic((previous) => ({ ...previous, [cell.date]: !current }));
    try {
      await check.mutateAsync({ id: habit.id, date: cell.date, done: !current });
    } catch {
      setOptimistic((previous) => ({ ...previous, [cell.date]: current }));
      toast({ title: t.habits.saveError, tone: "danger" });
    } finally {
      setOptimistic((previous) => {
        const next = { ...previous };
        delete next[cell.date];
        return next;
      });
    }
  };

  /* Стрілки рухають фокус по сітці; пробіл і Enter самі натискають кнопку. */
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const index = cellRefs.current.findIndex((cell) => cell === document.activeElement);
    if (index === -1) return;
    const back = event.key === "ArrowLeft" || event.key === "ArrowUp";
    const next = (index + (back ? -1 : 1) + cells.length) % cells.length;
    cellRefs.current[next]?.focus();
  };

  return (
    <div
      className="grid grid-cols-7 gap-1"
      role="group"
      aria-label={`${t.habits.weekGrid}: ${habit.title}`}
      onKeyDown={onKeyDown}
    >
      {cells.map((cell, index) => {
        const checked = stateOf(cell.date);
        const disabled = !canCheck(cell.date, today);
        const label = `${habit.title}, ${t.habits.weekdaysFull[cell.weekday - 1]}, ${formatDayMonth(cell.date)}, ${
          checked ? t.habits.cellDone : t.habits.cellNotDone
        }`;
        return (
          <button
            key={cell.date}
            ref={(element) => {
              cellRefs.current[index] = element;
            }}
            type="button"
            role="checkbox"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            data-testid={`habit-cell-${cell.date}`}
            onClick={(event) => void toggle(cell, event.timeStamp)}
            className={
              "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-md border text-xs " +
              (checked ? "border-accent bg-accent text-on-accent" : "border-line text-fg-secondary") +
              (disabled ? " opacity-40" : " hover:border-line-strong")
            }
          >
            <span aria-hidden="true">{t.journal.weekdays[cell.weekday - 1]}</span>
            <span className="tabular-nums">{Number(cell.date.slice(8, 10))}</span>
          </button>
        );
      })}
    </div>
  );
}

/* Смуга останніх 30 днів: точки-відмітки з текстовою альтернативою. */
function Last30Bar({ habit, today }: { habit: Habit; today: string }) {
  const t = useT();
  const marked = React.useMemo(() => new Set(habit.checkins_last_30 ?? []), [habit.checkins_last_30]);
  const days = Array.from({ length: 30 }, (_, index) => addDays(today, index - 29));
  const done = days.filter((date) => marked.has(date)).length;

  return (
    <div className="flex flex-col gap-1">
      <div
        className="flex flex-wrap gap-1"
        role="img"
        aria-label={`${t.habits.last30}: ${countLabel(done, t.habits.daysForms)} ${t.habits.of30}`}
      >
        {days.map((date) => (
          <span
            key={date}
            aria-hidden="true"
            title={formatDayMonth(date)}
            className={"size-2 rounded-full " + (marked.has(date) ? "bg-accent" : "bg-line")}
          />
        ))}
      </div>
      <p className="text-xs text-fg-secondary">
        {t.habits.last30}: {countLabel(done, t.habits.daysForms)} {t.habits.of30}
      </p>
    </div>
  );
}

function StreakLine({ habit }: { habit: Habit }) {
  const t = useT();
  const forms = streakForms(habit.cadence, t);
  const current = habit.current_streak ?? 0;
  const best = habit.best_streak ?? 0;

  if (current === 0 && best > 0) {
    /* Без тиску й без червоного: серія скінчилась — це запрошення, не провина. */
    return (
      <p className="text-xs text-fg-secondary" data-testid={`habit-streak-${habit.id}`}>
        {t.habits.streakBroken} {t.habits.best} — {countLabel(best, forms)}. {t.habits.streakBrokenHint}
      </p>
    );
  }

  return (
    <p className="text-xs text-fg-secondary" data-testid={`habit-streak-${habit.id}`}>
      {t.habits.streak}: {countLabel(current, forms)} · {t.habits.best}: {countLabel(best, forms)}
    </p>
  );
}

interface FormState {
  title: string;
  cadence: "daily" | "weekly";
  times: number;
  goalId: string;
  visibility: Visibility;
  aiAccess: AiAccess;
}

const NO_GOAL = "none";

const emptyForm: FormState = {
  title: "",
  cadence: "daily",
  times: 3,
  goalId: NO_GOAL,
  visibility: "private",
  aiAccess: "none",
};

function habitToForm(habit: Habit): FormState {
  return {
    title: habit.title,
    cadence: habit.cadence,
    times: habit.times_per_period ?? 1,
    goalId: habit.goal_id ?? NO_GOAL,
    visibility: (habit.visibility as Visibility) ?? "private",
    aiAccess: (habit.ai_access as AiAccess) ?? "none",
  };
}

/* Форма живе, доки її показано: початковий стан береться з props,
 * тому немає ефекту з setState (react-hooks/set-state-in-effect). */
function HabitFormDialog({ habit, onClose }: { habit: Habit | null; onClose: () => void }) {
  const t = useT();
  const { toast } = useToast();
  const create = useCreateHabit();
  const update = useUpdateHabit();
  const goalsQuery = useGoals();
  const goals = goalsQuery.data?.data ?? [];
  const [form, setForm] = React.useState<FormState>(() => (habit ? habitToForm(habit) : emptyForm));
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const pending = create.isPending || update.isPending;

  const submit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    setFieldErrors({});
    const payload = {
      title: form.title.trim(),
      cadence: form.cadence,
      times_per_period: form.cadence === "weekly" ? form.times : 1,
      goal_id: form.goalId === NO_GOAL ? null : form.goalId,
      visibility: form.visibility,
      ai_access: form.aiAccess,
    };
    try {
      if (habit) {
        await update.mutateAsync({ id: habit.id, patch: payload });
      } else {
        await create.mutateAsync(payload);
      }
      onClose();
    } catch (error) {
      const problem = (error as { problem?: { errors?: Record<string, string[]> } }).problem;
      if (problem?.errors) {
        const next: Record<string, string> = {};
        for (const [key, messages] of Object.entries(problem.errors)) {
          next[key] = messages[0] ?? t.errors.apiTitle;
        }
        setFieldErrors(next);
      }
      toast({ title: t.habits.saveError, tone: "danger" });
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent>
        <DialogTitle>{habit ? t.habits.formEdit : t.habits.formNew}</DialogTitle>
        <DialogDescription>{t.habits.emptyHint}</DialogDescription>
        <form className="flex flex-col gap-4" onSubmit={(event) => void submit(event)}>
          <FormField
            label={t.habits.formTitle}
            htmlFor="habit-title"
            hint={t.habits.formTitleHint}
            error={fieldErrors.title}
          >
            <Input
              id="habit-title"
              value={form.title}
              onChange={(event) => setForm((previous) => ({ ...previous, title: event.target.value }))}
              placeholder={t.habits.namePlaceholder}
              autoComplete="off"
            />
          </FormField>

          <FormField label={t.habits.formCadence} htmlFor="habit-cadence" error={fieldErrors.cadence}>
            <Select
              value={form.cadence}
              onValueChange={(value) =>
                setForm((previous) => ({ ...previous, cadence: value as FormState["cadence"] }))
              }
            >
              <SelectTrigger id="habit-cadence" aria-label={t.habits.formCadence}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">{t.habits.cadenceDaily}</SelectItem>
                <SelectItem value="weekly">{t.habits.cadenceWeekly}</SelectItem>
              </SelectContent>
            </Select>
          </FormField>

          {form.cadence === "weekly" ? (
            <FormField label={t.habits.formTimes} htmlFor="habit-times" error={fieldErrors.times_per_period}>
              <Select
                value={String(form.times)}
                onValueChange={(value) => setForm((previous) => ({ ...previous, times: Number(value) }))}
              >
                <SelectTrigger id="habit-times" aria-label={t.habits.formTimes}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5, 6, 7].map((value) => (
                    <SelectItem key={value} value={String(value)}>
                      {rhythmLabel("weekly", value, {
                        daily: t.habits.cadenceDaily,
                        perWeek: t.habits.rhythmPerWeek,
                        times: t.habits.timesForms,
                      })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          ) : null}

          <FormField label={t.habits.formGoal} htmlFor="habit-goal" error={fieldErrors.goal_id}>
            <Select
              value={form.goalId}
              onValueChange={(value) => setForm((previous) => ({ ...previous, goalId: value }))}
            >
              <SelectTrigger id="habit-goal" aria-label={t.habits.formGoal}>
                <SelectValue placeholder={t.habits.goalNone} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_GOAL}>{t.habits.goalNone}</SelectItem>
                {goals.map((goal) => (
                  <SelectItem key={goal.id} value={goal.id}>
                    {goal.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <PrivacyPanel
            visibility={form.visibility}
            aiAccess={form.aiAccess}
            onChange={(next) => setForm((previous) => ({ ...previous, ...next }))}
            idPrefix="habit-form"
          />

          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              {t.common.cancel}
            </Button>
            <Button type="submit" size="sm" loading={pending}>
              {t.common.save}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function HabitRow({
  habit,
  today,
  archivedView,
  onEdit,
}: {
  habit: Habit;
  today: string;
  archivedView: boolean;
  onEdit: (habit: Habit) => void;
}) {
  const t = useT();
  const update = useUpdateHabit();
  const remove = useDeleteHabit();
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const setArchived = async (value: boolean): Promise<void> => {
    await update.mutateAsync({ id: habit.id, patch: { is_archived: value } });
  };

  return (
    <Card className="flex flex-col gap-3" data-testid={`habit-row-${habit.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="font-display text-lg leading-snug text-fg">{habit.title}</span>
          <span className="text-xs text-fg-secondary">
            {rhythm(habit.cadence, habit.times_per_period, t)}
          </span>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" aria-label={`${t.habits.menuLabel}: ${habit.title}`}>
              <MoreHorizontal aria-hidden="true" className="size-4" strokeWidth={1.5} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {archivedView ? (
              <>
                <DropdownMenuItem onSelect={() => void setArchived(false)}>
                  {t.habits.unarchive}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setConfirmDelete(true)} className="text-danger">
                  {t.common.delete}
                </DropdownMenuItem>
              </>
            ) : (
              <>
                <DropdownMenuItem onSelect={() => onEdit(habit)}>{t.common.edit}</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void setArchived(true)}>{t.habits.archive}</DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {archivedView ? null : (
        <>
          <WeekGrid habit={habit} today={today} />
          <StreakLine habit={habit} />
          <Last30Bar habit={habit} today={today} />
        </>
      )}

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogTitle>{t.habits.deleteConfirmTitle}</DialogTitle>
          <DialogDescription>{t.habits.deleteConfirmText}</DialogDescription>
          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
              {t.common.cancel}
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={remove.isPending}
              onClick={() => {
                void remove
                  .mutateAsync(habit.id)
                  .then(() => setConfirmDelete(false))
                  .catch(() => undefined);
              }}
            >
              {t.common.delete}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

/* Звички: сітка тижня, серії, смуга 30 днів, форма й архів (T-142). */
export function HabitsScreen() {
  const t = useT();
  const [archivedView, setArchivedView] = React.useState(false);
  const habits = useHabits({ archived: archivedView });
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Habit | null>(null);
  const today = useTodayDate() ?? "";

  const list = habits.data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <SetPageTitle title={t.habits.title} />
      <PageHeader
        title={t.habits.title}
        description={t.growth.subtitle}
        actions={
          <Button size="sm" onClick={() => setFormOpen(true)}>
            {t.habits.add}
          </Button>
        }
      >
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

      <label className="flex items-center gap-2 text-sm text-fg-secondary">
        <Switch checked={archivedView} onCheckedChange={setArchivedView} aria-label={t.habits.archiveToggle} />
        {t.habits.archiveToggle}
      </label>

      {habits.isLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : habits.isError ? (
        <ErrorState
          title={t.habits.title}
          description={t.habits.saveError}
          onRetry={() => void habits.refetch()}
        />
      ) : list.length === 0 ? (
        <EmptyState
          title={archivedView ? t.habits.archiveEmpty : t.habits.empty}
          description={archivedView ? t.habits.archiveEmptyHint : t.habits.emptyHint}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <SectionHeading
            title={archivedView ? t.habits.archiveToggle : t.habits.title}
            level={2}
          />
          {list.map((habit) => (
            <HabitRow
              key={habit.id}
              habit={habit}
              today={today}
              archivedView={archivedView}
              onEdit={(habitToEdit) => {
                setEditing(habitToEdit);
                setFormOpen(true);
              }}
            />
          ))}
        </div>
      )}

      {formOpen ? (
        <HabitFormDialog
          key={editing?.id ?? "new"}
          habit={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
        />
      ) : null}
    </div>
  );
}
