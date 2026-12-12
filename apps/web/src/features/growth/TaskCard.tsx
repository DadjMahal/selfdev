"use client";

import * as React from "react";
import { FormField } from "@/components/patterns/F1";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input, Textarea } from "@/components/ui/Input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import {
  useCreateTask,
  useDeleteTask,
  useGoals,
  useUpdateTask,
  type Task,
} from "@/features/growth/api";
import { dueDateFor, type MoveTarget } from "@/features/growth/lib/groups";
import { useT } from "@/i18n/useT";

/*
 * Картка завдання (T-144): назва, нотатка, термін, пріоритет, ціль, статус,
 * швидке перенесення й видалення зі «Скасувати» у сповіщенні.
 */

const NO_GOAL = "none";

export function TaskCard({
  task,
  today,
  onClose,
}: {
  task: Task;
  today: string;
  onClose: () => void;
}) {
  const t = useT();
  const { toast } = useToast();
  const update = useUpdateTask();
  const remove = useDeleteTask();
  const create = useCreateTask();
  const goals = useGoals();

  const [title, setTitle] = React.useState(task.title);
  const [notes, setNotes] = React.useState(task.notes ?? "");
  const [due, setDue] = React.useState(task.due_date ?? "");
  const [priority, setPriority] = React.useState(String(task.priority ?? 3));
  const [status, setStatus] = React.useState(task.status);
  const [goalId, setGoalId] = React.useState(task.goal_id ?? NO_GOAL);

  const save = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    try {
      await update.mutateAsync({
        id: task.id,
        patch: {
          title: title.trim() || task.title,
          notes: notes.trim() || null,
          due_date: due || null,
          priority: Number(priority),
          status,
          goal_id: goalId === NO_GOAL ? null : goalId,
        },
      });
      onClose();
    } catch {
      toast({ title: t.tasks.saveError, tone: "danger" });
    }
  };

  const move = (target: MoveTarget) => {
    update.mutate({ id: task.id, patch: { due_date: dueDateFor(target, today) } });
    onClose();
  };

  const deleteWithUndo = () => {
    const snapshot = task;
    remove.mutate(snapshot.id);
    onClose();
    toast({
      title: t.tasks.deleted,
      tone: "info",
      action: {
        label: t.tasks.undo,
        onClick: () => {
          create.mutate({
            title: snapshot.title,
            notes: snapshot.notes ?? null,
            due_date: snapshot.due_date ?? null,
            priority: snapshot.priority,
            goal_id: snapshot.goal_id ?? null,
          });
        },
      },
    });
  };

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent>
        <DialogTitle>{t.tasks.cardTitle}</DialogTitle>
        <DialogDescription>{t.tasks.cardHint}</DialogDescription>
        <form className="flex flex-col gap-4" onSubmit={(event) => void save(event)}>
          <FormField label={t.tasks.cardTitle} htmlFor="task-title">
            <Input
              id="task-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              autoComplete="off"
            />
          </FormField>

          <FormField label={t.tasks.notes} htmlFor="task-notes">
            <Textarea
              id="task-notes"
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={t.growth.due} htmlFor="task-due">
              <Input id="task-due" type="date" value={due} onChange={(event) => setDue(event.target.value)} />
            </FormField>

            <FormField label={t.growth.priority} htmlFor="task-priority">
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger id="task-priority" aria-label={t.growth.priority}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4].map((value) => (
                    <SelectItem key={value} value={String(value)}>
                      {value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={t.tasks.status} htmlFor="task-status">
              <Select value={status} onValueChange={(value) => setStatus(value as Task["status"])}>
                <SelectTrigger id="task-status" aria-label={t.tasks.status}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">{t.tasks.statusTodo}</SelectItem>
                  <SelectItem value="doing">{t.tasks.statusDoing}</SelectItem>
                  <SelectItem value="done">{t.tasks.statusDone}</SelectItem>
                </SelectContent>
              </Select>
            </FormField>

            <FormField label={t.growth.goal} htmlFor="task-goal">
              <Select value={goalId} onValueChange={setGoalId}>
                <SelectTrigger id="task-goal" aria-label={t.growth.goal}>
                  <SelectValue placeholder={t.tasks.goalNone} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_GOAL}>{t.tasks.goalNone}</SelectItem>
                  {(goals.data?.data ?? []).map((goal) => (
                    <SelectItem key={goal.id} value={goal.id}>
                      {goal.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <section className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg">{t.tasks.moveLabel}</span>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="secondary" onClick={() => move("today")}>
                {t.tasks.moveToday}
              </Button>
              <Button type="button" size="sm" variant="secondary" onClick={() => move("tomorrow")}>
                {t.tasks.moveTomorrow}
              </Button>
              <Button type="button" size="sm" variant="secondary" onClick={() => move("next-week")}>
                {t.tasks.moveNextWeek}
              </Button>
              <Button type="button" size="sm" variant="secondary" onClick={() => move("none")}>
                {t.tasks.moveNone}
              </Button>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button type="button" variant="ghost" size="sm" className="text-danger" onClick={deleteWithUndo}>
              {t.common.delete}
            </Button>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                {t.common.cancel}
              </Button>
              <Button type="submit" size="sm" loading={update.isPending}>
                {t.common.save}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
