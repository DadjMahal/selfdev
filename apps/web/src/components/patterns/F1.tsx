"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/useT";
import { Button } from "@/components/ui/Button";
import { addDays, formatDayMonth, startOfWeek, weekday } from "@/lib/dates";

/**
 * Спільні шаблони світу «Я» (T-110). Кожен керується клавіатурою й має текстову
 * альтернативу, щоб стан читався не лише кольором.
 */

export type Visibility = "private" | "workspace" | "shared" | "public";
export type AiAccess = "none" | "on_request" | "allowed";

/** Приватність простими словами + окремий крок підтвердження для AI. */
export function PrivacyPanel({
  visibility,
  aiAccess,
  onChange,
  idPrefix = "privacy",
}: {
  visibility: Visibility;
  aiAccess: AiAccess;
  onChange: (next: { visibility: Visibility; aiAccess: AiAccess }) => void;
  idPrefix?: string;
}) {
  const t = useT();
  const [pendingAi, setPendingAi] = React.useState<AiAccess | null>(null);

  const visibilityOptions: Visibility[] = ["private", "workspace", "shared", "public"];
  const aiOptions: AiAccess[] = ["none", "on_request", "allowed"];

  const chooseAi = (value: AiAccess) => {
    if (aiAccess === "none" && value !== "none") {
      setPendingAi(value);
      return;
    }
    onChange({ visibility, aiAccess: value });
  };

  return (
    <section className="flex flex-col gap-3 rounded-md border border-line bg-surface p-3">
      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium text-fg">{t.privacy.visibleLabel}</span>
        <p className="text-xs text-fg-secondary">{t.privacy.visibilityHint[visibility]}</p>
      </div>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">{t.privacy.visibleLabel}</legend>
        {visibilityOptions.map((value) => (
          <label
            key={value}
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center rounded-md border px-3 text-sm",
              visibility === value ? "border-accent text-fg" : "border-line text-fg-secondary",
            )}
          >
            <input
              type="radio"
              name={`${idPrefix}-visibility`}
              value={value}
              checked={visibility === value}
              onChange={() => onChange({ visibility: value, aiAccess })}
              className="sr-only"
            />
            {t.privacy.visibilityOptions[value]}
          </label>
        ))}
      </fieldset>

      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium text-fg">{t.privacy.aiLabel}</span>
        <p className="text-xs text-fg-secondary">{t.privacy.aiHint[aiAccess]}</p>
      </div>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">{t.privacy.aiLabel}</legend>
        {aiOptions.map((value) => (
          <label
            key={value}
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center rounded-md border px-3 text-sm",
              aiAccess === value ? "border-accent text-fg" : "border-line text-fg-secondary",
            )}
          >
            <input
              type="radio"
              name={`${idPrefix}-ai`}
              value={value}
              checked={aiAccess === value}
              onChange={() => chooseAi(value)}
              className="sr-only"
            />
            {t.privacy.aiOptions[value]}
          </label>
        ))}
      </fieldset>

      {pendingAi ? (
        <div role="alertdialog" aria-label={t.privacy.confirmTitle} className="flex flex-col gap-2 rounded-md border border-warning p-3">
          <p className="text-sm text-fg">{t.privacy.confirmText}</p>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => {
                onChange({ visibility, aiAccess: pendingAi });
                setPendingAi(null);
              }}
            >
              {t.privacy.confirmYes}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setPendingAi(null)}>
              {t.privacy.confirmNo}
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

/** Поле форми: підпис, підказка й помилка з `Problem.errors`. */
export function FormField({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="text-sm font-medium text-fg">
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs text-fg-secondary">{hint}</p> : null}
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Діє-посилання розділу. */
export function SubNav({
  items,
  current,
  label,
}: {
  items: { href: string; label: string }[];
  current: string;
  label: string;
}) {
  return (
    <nav aria-label={label} className="-mx-1 overflow-x-auto px-1">
      <ul className="flex min-w-max gap-1">
        {items.map((item) => {
          const active = item.href === current;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-md px-3 text-sm",
                  active ? "bg-elevated text-fg" : "text-fg-secondary hover:bg-surface hover:text-fg",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Смуга місяця з позначками днів; керується стрілками. */
export function MonthStrip({
  month,
  marked,
  selected,
  onSelect,
}: {
  month: string;
  marked: string[];
  selected?: string;
  onSelect?: (date: string) => void;
}) {
  const t = useT();
  const first = `${month}-01`;
  const daysInMonth = Number(formatDayMonth(addDays(`${month}-01`, 31)).split(" ")[0]) ? 31 : 31;
  const offset = weekday(first) - 1;
  const cells: (string | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => addDays(first, index)),
  ];
  const markedSet = new Set(marked);

  return (
    <div className="flex flex-col gap-1" role="group" aria-label={t.journal.monthStrip}>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-fg-muted">
        {t.journal.weekdays.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((date, index) =>
          date ? (
            <button
              key={date}
              type="button"
              onClick={() => onSelect?.(date)}
              aria-pressed={selected === date}
              aria-label={`${formatDayMonth(date)}${markedSet.has(date) ? `, ${t.journal.hasEntries}` : ""}`}
              className={cn(
                "relative flex aspect-square items-center justify-center rounded-md text-sm",
                selected === date ? "bg-elevated text-fg" : "text-fg-secondary hover:bg-surface",
              )}
            >
              {Number(date.slice(8, 10))}
              {markedSet.has(date) ? (
                <span aria-hidden="true" className="absolute bottom-1 size-1 rounded-full bg-accent" />
              ) : null}
            </button>
          ) : (
            <span key={`empty-${index}`} aria-hidden="true" />
          ),
        )}
      </div>
    </div>
  );
}

/** Прогрес із текстовою альтернативою. */
export function ProgressBar({
  value,
  label,
  caption,
}: {
  value: number;
  label: string;
  caption?: string;
}) {
  const percent = Math.round(Math.min(Math.max(value, 0), 1) * 100);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2 text-xs text-fg-secondary">
        <span>{label}</span>
        <span className="tabular-nums">{caption ?? `${percent}%`}</span>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={label}
        className="h-1.5 overflow-hidden rounded-full bg-line"
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/** Настрій 1–5: підписи роблять стан зрозумілим без кольору. */
export function MoodScale({
  value,
  onChange,
  name = "mood",
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  name?: string;
}) {
  const t = useT();
  return (
    <fieldset className="flex flex-wrap gap-1">
      <legend className="sr-only">{t.journal.mood}</legend>
      {t.journal.moodOptions.map((label, index) => {
        const mood = index + 1;
        const active = value === mood;
        return (
          <label
            key={label}
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-md border px-2 text-sm",
              active ? "border-accent text-fg" : "border-line text-fg-secondary",
            )}
          >
            <input
              type="radio"
              name={name}
              value={mood}
              checked={active}
              onChange={() => onChange(active ? null : mood)}
              className="sr-only"
            />
            <span className="tabular-nums">{mood}</span>
            <span className="text-xs">{label}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

/** Кругла відмітка з ціллю дотику 44 px. */
export function RoundCheck({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full border",
        checked ? "border-accent bg-accent text-on-accent" : "border-line text-fg-muted hover:border-line-strong",
      )}
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}>
        {checked ? <path d="m5 13 4 4L19 7" /> : <circle cx="12" cy="12" r="2" />}
      </svg>
    </button>
  );
}

/** Рядок швидкого додавання. */
export function QuickAddRow({
  placeholder,
  onSubmit,
  submitLabel,
}: {
  placeholder: string;
  onSubmit: (value: string) => void;
  submitLabel: string;
}) {
  const [value, setValue] = React.useState("");
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!value.trim()) return;
        onSubmit(value.trim());
        setValue("");
      }}
    >
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-h-11 flex-1 rounded-md border border-line bg-surface px-3 text-sm text-fg"
      />
      <Button type="submit" size="sm" variant="ghost" aria-label={submitLabel}>
        <ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
      </Button>
    </form>
  );
}

/** Перемикач періоду «назад/вперед» для підсумків і огляду. */
export function PeriodSwitcher({
  label,
  onPrev,
  onNext,
  nextDisabled,
}: {
  label: string;
  onPrev: () => void;
  onNext: () => void;
  nextDisabled?: boolean;
}) {
  const t = useT();
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onPrev}
        aria-label={t.common.previous}
        className="inline-flex size-11 items-center justify-center rounded-md border border-line text-fg-secondary"
      >
        <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={1.5} />
      </button>
      <span className="min-w-32 text-center text-sm font-medium text-fg">{label}</span>
      <button
        type="button"
        onClick={onNext}
        disabled={nextDisabled}
        aria-label={t.common.next}
        className="inline-flex size-11 items-center justify-center rounded-md border border-line text-fg-secondary disabled:opacity-40"
      >
        <ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
      </button>
    </div>
  );
}

/** Перший день тижня для сітки звичок. */
export function weekStart(date: string): string {
  return startOfWeek(date);
}
