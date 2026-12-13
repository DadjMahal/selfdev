"use client";

import * as React from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { useCapture } from "@/lib/inbox/api";
import { suggestCapture, type CaptureReason } from "@/features/inbox/lib/suggest";
import { useTodayDate } from "@/lib/use-today";
import { addDays, formatDayMonth } from "@/lib/dates";
import { useT } from "@/i18n/useT";

type Hint = "task" | "journal" | "idea";
/** «Розберу потім» — це відсутність підказки: запис чекає у «Вхідних». */
type Choice = Hint | "later";

const DRAFT_KEY = "ms-capture-draft";

/** «сьогодні», «завтра» або дата: так дата читається в рядку підказки (T-323). */
function dayLabel(date: string, today: string, t: ReturnType<typeof useT>): string {
  if (date === today) return t.tasks.dueToday;
  if (date === addDays(today, 1)) return t.tasks.dueTomorrow;
  return formatDayMonth(date);
}

/**
 * Швидке захоплення v2 (T-323): людина пише як думається, застосунок сам підказує,
 * чим це може стати. Ручний вибір сильніший за підказку й не скидається, поки
 * людина пише далі; «Розберу потім» лишає текст у «Вхідних».
 */
export function QuickCapture({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
}) {
  const t = useT();
  const { toast } = useToast();
  const client = useQueryClient();
  const capture = useCapture();
  const today = useTodayDate();

  const [text, setText] = React.useState(() =>
    typeof window === "undefined" ? "" : (window.localStorage.getItem(DRAFT_KEY) ?? ""),
  );
  const [manual, setManual] = React.useState<Choice | null>(null);
  const [savedAs, setSavedAs] = React.useState<{ choice: Choice; route: string } | null>(null);
  const [failed, setFailed] = React.useState(false);

  const trimmed = text.trim();
  const suggestion = React.useMemo(
    () => (trimmed.length > 0 ? suggestCapture(trimmed, today) : null),
    [trimmed, today],
  );
  const suggestedKind: Hint | null = suggestion?.kind ?? null;
  const choice: Choice = manual ?? suggestedKind ?? "later";
  const dueDate = suggestion?.dueDate ?? null;
  const dueTime = suggestion?.dueTime ?? null;

  const remember = (value: string) => {
    setText(value);
    setFailed(false);
    if (typeof window !== "undefined") window.localStorage.setItem(DRAFT_KEY, value);
  };

  const reset = () => {
    setText("");
    setManual(null);
    setFailed(false);
    window.localStorage.removeItem(DRAFT_KEY);
  };

  const save = async () => {
    if (trimmed.length === 0) return;
    const hint = choice === "later" ? undefined : choice;
    const payload =
      hint === "task"
        ? {
            text: suggestion?.cleanText ?? trimmed,
            hint,
            ...(dueDate ? { due_date: dueDate } : {}),
            ...(dueDate && dueTime ? { due_time: dueTime } : {}),
          }
        : hint
          ? { text: suggestion?.cleanText ?? trimmed, hint }
          : { text };
    try {
      const item = await capture.mutateAsync(payload);
      const route =
        choice === "task"
          ? "/growth/tasks"
          : choice === "journal"
            ? "/journal"
            : choice === "idea"
              ? "/journal"
              : "/inbox";
      setSavedAs({ choice, route });
      reset();
      void client.invalidateQueries({ queryKey: ["inbox"] });
      toast({
        title: t.capture.savedAs[choice],
        description: item.result?.label ?? item.text,
        tone: "success",
      });
    } catch {
      setFailed(true);
      toast({ title: t.capture.failed, tone: "danger" });
    }
  };

  const reasonLabel = suggestion?.reason ? t.capture.reasons[suggestion.reason as CaptureReason] : null;
  const kindLabel = suggestedKind ? t.capture.hintKinds[suggestedKind] : t.capture.hintKinds.later;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby="capture-hint">
        <DialogTitle>{t.capture.title}</DialogTitle>
        <div className="ms-capture-box">
          <textarea
            autoFocus
            className="ms-capture"
            value={text}
            onChange={(event) => remember(event.target.value)}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") void save();
            }}
            placeholder={t.capture.placeholderV2}
            aria-label={t.capture.title}
            rows={3}
          />
        </div>

        <p className="ms-hint" id="capture-hint">
          {trimmed.length === 0 ? (
            t.capture.hintIdle
          ) : (
            <>
              <strong>{kindLabel}</strong>
              {reasonLabel ? ` — ${reasonLabel}` : ""}
              {choice === "task" && dueDate
                ? ` · ${dayLabel(dueDate, today, t)}${dueTime ? `, ${dueTime}` : ""}`
                : ""}
            </>
          )}
        </p>

        <div className="ms-inline" role="group" aria-label={t.capture.title}>
          {(
            [
              ["task", t.capture.chips.task],
              ["journal", t.capture.chips.journal],
              ["idea", t.capture.chips.idea],
              ["later", t.capture.chips.later],
            ] as [Choice, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className="ms-chip"
              aria-pressed={choice === value}
              onClick={() => setManual(value)}
            >
              {label}
            </button>
          ))}
          {choice === "task" && dueDate ? (
            <button type="button" className="ms-chip" onClick={() => setManual("later")}>
              {t.capture.withoutDate}
            </button>
          ) : null}
        </div>

        <div className="ms-dialog-foot">
          <span className="ms-small">
            {savedAs ? (
              <>
                {t.capture.savedAs[savedAs.choice]} ·{" "}
                <Link href={savedAs.route}>{t.capture.openSaved}</Link>
              </>
            ) : (
              t.capture.hintKeys
            )}
          </span>
          <span className="ms-inline">
            {failed ? (
              <Button size="sm" variant="secondary" onClick={() => void save()}>
                {t.capture.retry}
              </Button>
            ) : null}
            <Button size="sm" onClick={() => void save()} loading={capture.isPending} disabled={trimmed.length === 0}>
              {t.capture.save}
            </Button>
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
