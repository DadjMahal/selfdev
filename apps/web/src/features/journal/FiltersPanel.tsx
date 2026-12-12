"use client";

import { MonthStrip } from "@/components/patterns/F1";
import { SectionHeading } from "@/components/patterns/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { useT } from "@/i18n/useT";

/*
 * Панель фільтрів стрічки щоденника (T-146). Один компонент на два місця:
 * бічна колонка на широкому екрані й висувна панель на телефоні. Через
 * `idPrefix` поля мають різні id, щоб у документі не було дублів.
 */

const KINDS = ["note", "reflection", "idea", "gratitude", "dream", "intention"] as const;

export interface FeedFilters {
  kind: string;
  mood: string;
  tag: string;
  q: string;
  from: string;
  to: string;
}

export function FiltersPanel({
  idPrefix,
  filters,
  search,
  onSearch,
  onChange,
  onReset,
  month,
  marked,
  day,
}: {
  idPrefix: string;
  filters: FeedFilters;
  search: string;
  onSearch: (value: string) => void;
  onChange: (patch: Record<string, string>) => void;
  onReset: () => void;
  month: string;
  marked: string[];
  day: string | null;
}) {
  const t = useT();

  return (
    <>
      <Card className="flex flex-col gap-2">
        <SectionHeading title={t.journal.monthStrip} level={3} />
        {marked.length === 0 && !day ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <MonthStrip
            month={month}
            marked={marked}
            selected={filters.from || undefined}
            onSelect={(date) => onChange({ from: date, to: date })}
          />
        )}
      </Card>

      <Card className="flex flex-col gap-2">
        <SectionHeading title={t.journal.filters} level={3} />
        <label className="text-xs text-fg-muted" htmlFor={`${idPrefix}-q`}>
          {t.common.search}
        </label>
        <input
          id={`${idPrefix}-q`}
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          className="min-h-11 rounded-md border border-line bg-canvas px-3 text-sm"
        />
        <fieldset className="flex flex-wrap gap-1">
          <legend className="text-xs text-fg-muted">{t.journal.kind}</legend>
          {KINDS.map((kind) => {
            const active = filters.kind.split(",").includes(kind);
            return (
              <label
                key={kind}
                className={`inline-flex min-h-11 cursor-pointer items-center rounded-md border px-2 text-xs ${active ? "border-accent text-fg" : "border-line text-fg-secondary"}`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={active}
                  onChange={() => {
                    const set = new Set(filters.kind.split(",").filter(Boolean));
                    if (active) set.delete(kind);
                    else set.add(kind);
                    onChange({ kind: [...set].join(",") });
                  }}
                />
                {t.journal.kindsLabels[kind]}
              </label>
            );
          })}
        </fieldset>
        <label className="text-xs text-fg-muted" htmlFor={`${idPrefix}-tag`}>
          {t.journal.tags}
        </label>
        <input
          id={`${idPrefix}-tag`}
          value={filters.tag}
          onChange={(event) => onChange({ tag: event.target.value })}
          className="min-h-11 rounded-md border border-line bg-canvas px-3 text-sm"
        />
        <label className="text-xs text-fg-muted" htmlFor={`${idPrefix}-mood`}>
          {t.journal.mood}
        </label>
        <select
          id={`${idPrefix}-mood`}
          value={filters.mood}
          onChange={(event) => onChange({ mood: event.target.value })}
          className="min-h-11 rounded-md border border-line bg-canvas px-3 text-sm"
        >
          <option value="">{t.common.all}</option>
          {[1, 2, 3, 4, 5].map((mood) => (
            <option key={mood} value={mood}>
              {mood} · {t.journal.moodOptions[mood - 1]}
            </option>
          ))}
        </select>
        <Button size="sm" variant="ghost" onClick={onReset}>
          {t.journal.resetFilters}
        </Button>
      </Card>
    </>
  );
}
