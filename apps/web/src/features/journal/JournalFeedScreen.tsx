"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SubNav, MonthStrip } from "@/components/patterns/F1";
import { PageHeader, SectionHeading } from "@/components/patterns/PageHeader";
import { EmptyState, ErrorState } from "@/components/patterns/States";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import { useJournalPages, useJournalSummary } from "@/features/journal/api";
import { groupEntriesByDay } from "@/features/journal/lib/feed";
import { totalLabelFor } from "@/features/journal/lib/counts";
import { useTodayDate } from "@/lib/use-today";
import { plainText } from "@/lib/markdown";
import { endOfMonth, formatDayMonth, startOfMonth } from "@/lib/dates";
import { useT } from "@/i18n/useT";

const KINDS = ["note", "reflection", "idea", "gratitude", "dream", "intention"] as const;

export function JournalFeedScreen() {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const today = { date: useTodayDate() };

  const filters = {
    kind: params.get("kind") ?? "",
    mood: params.get("mood") ?? "",
    tag: params.get("tag") ?? "",
    q: params.get("q") ?? "",
    from: params.get("from") ?? "",
    to: params.get("to") ?? "",
  };

  const [search, setSearch] = React.useState(filters.q);

  const query = useJournalPages(filters);
  const shown = React.useMemo(
    () => (query.data?.pages ?? []).flatMap((page) => page.data),
    [query.data],
  );
  const day = today?.date ?? null;
  const monthStart = filters.from || (day ? startOfMonth(day) : null);
  const monthEnd = filters.to || (day ? endOfMonth(day) : null);
  const summary = useJournalSummary(monthStart, monthEnd);

  const setFilters = React.useCallback(
    (patch: Record<string, string>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [params, pathname, router],
  );

  // Адресу змінюємо лише після вводу людини: відкриття сторінки не робить router.replace (I-04).
  const searchRef = React.useRef(search);
  React.useEffect(() => {
    if (search === searchRef.current && search === filters.q) return;
    const id = window.setTimeout(() => {
      searchRef.current = search;
      setFilters({ q: search });
    }, 300);
    return () => window.clearTimeout(id);
  }, [search, filters.q, setFilters]);

  const days = groupEntriesByDay(shown, day);
  const hasFilters = Object.values(filters).some(Boolean);
  const lastPage = query.data?.pages.at(-1);
  const total = lastPage?.meta.total ?? shown.length;
  const totalLabel = totalLabelFor(total, t.journal);

  return (
    <div className="flex flex-col gap-6">
      <SetPageTitle title={t.journal.title} />
      <PageHeader
        title={t.journal.title}
        description={
          hasFilters || query.data ? `${t.journal.subtitle} · ${totalLabel}` : t.journal.subtitle
        }
        actions={
          <Button asChild size="sm">
            <Link href="/journal/new">{t.journal.newEntry}</Link>
          </Button>
        }
      >
        <SubNav
          label={t.journal.title}
          current={pathname}
          items={[
            { href: "/journal", label: t.journal.feed },
            { href: "/journal/summary", label: t.journal.summary },
          ]}
        />
      </PageHeader>

      <div className="flex flex-col gap-4 lg:flex-row">
        <aside className="flex flex-col gap-4 lg:w-72 lg:shrink-0">
          <Card className="flex flex-col gap-2">
            <SectionHeading title={t.journal.monthStrip} level={3} />
            {summary.isLoading || (!monthStart && !summary.data) ? (
              <Skeleton className="h-32 w-full" />
            ) : summary.data ? (
              <MonthStrip
                month={(filters.from || day || "").slice(0, 7)}
                marked={summary.data.days_with_entries.map((item) => item.date)}
                selected={filters.from || undefined}
                onSelect={(date) => setFilters({ from: date, to: date })}
              />
            ) : (
              <Skeleton className="h-32 w-full" />
            )}
          </Card>

          <Card className="flex flex-col gap-2">
            <SectionHeading title={t.journal.filters} level={3} />
            <label className="text-xs text-fg-muted" htmlFor="filter-q">
              {t.common.search}
            </label>
            <input
              id="filter-q"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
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
                        setFilters({ kind: [...set].join(",") });
                      }}
                    />
                    {t.journal.kindsLabels[kind]}
                  </label>
                );
              })}
            </fieldset>
            <label className="text-xs text-fg-muted" htmlFor="filter-tag">
              {t.journal.tags}
            </label>
            <input
              id="filter-tag"
              value={filters.tag}
              onChange={(event) => setFilters({ tag: event.target.value })}
              className="min-h-11 rounded-md border border-line bg-canvas px-3 text-sm"
            />
            <label className="text-xs text-fg-muted" htmlFor="filter-mood">
              {t.journal.mood}
            </label>
            <select
              id="filter-mood"
              value={filters.mood}
              onChange={(event) => setFilters({ mood: event.target.value })}
              className="min-h-11 rounded-md border border-line bg-canvas px-3 text-sm"
            >
              <option value="">{t.common.all}</option>
              {[1, 2, 3, 4, 5].map((mood) => (
                <option key={mood} value={mood}>
                  {mood} · {t.journal.moodOptions[mood - 1]}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setSearch("");
                router.replace(pathname, { scroll: false });
              }}
            >
              {t.journal.resetFilters}
            </Button>
          </Card>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {query.isLoading ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : query.isError ? (
            <ErrorState title={t.journal.error} description={t.journal.emptyHint} onRetry={() => void query.refetch()} />
          ) : days.length === 0 ? (
            <EmptyState
              title={t.journal.empty}
              description={Object.values(filters).some(Boolean) ? t.journal.nothingFound : t.journal.emptyHint}
              actionLabel={t.journal.newEntry}
              onAction={() => router.push("/journal/new")}
            />
          ) : (
            days.map((group) => (
              <section key={group.date} className="flex flex-col gap-2">
                <h2 className="text-xs uppercase tracking-wide text-fg-muted">
                  {group.labelKey === "today"
                    ? t.common.today
                    : group.labelKey === "yesterday"
                      ? t.journal.dayYesterday
                      : formatDayMonth(group.date)}
                </h2>
                <ul className="flex flex-col gap-2">
                  {group.entries.map((entry) => (
                    <li key={entry.id} data-entry-card="">
                      <Link
                        href={`/journal/${entry.id}`}
                        className="flex flex-col gap-2 rounded-md border border-line bg-surface p-3 hover:border-line-strong"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="neutral">{t.journal.kindsLabels[entry.kind]}</Badge>
                          {entry.mood ? <Badge tone="moon">{t.journal.moodOptions[entry.mood - 1]}</Badge> : null}
                          <span className="ml-auto text-xs text-fg-muted">
                            {entry.ai_access === "none" ? t.privacy.aiAccess.none : t.privacy.aiAccess.summary}
                          </span>
                        </div>
                        {entry.title ? <p className="font-display text-lg text-fg">{entry.title}</p> : null}
                        <p className="line-clamp-3 text-sm text-fg-secondary">{plainText(entry.body_md)}</p>
                        <div className="flex flex-wrap gap-1">
                          {entry.tags.map((tag) => (
                            <Badge key={tag} tone="neutral">
                              #{tag}
                            </Badge>
                          ))}
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}

          {query.hasNextPage ? (
            <Button
              variant="secondary"
              size="sm"
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            >
              {t.journal.showMore}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
