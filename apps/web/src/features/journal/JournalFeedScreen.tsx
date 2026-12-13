"use client";

import * as React from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { EmptyState, ErrorState } from "@/components/patterns/States";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Chip, Segment } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/Sheet";
import { Skeleton } from "@/components/ui/Skeleton";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import { useDayIntent, useJournalPages, useJournalSummary } from "@/features/journal/api";
import { FiltersPanel } from "@/features/journal/FiltersPanel";
import { groupEntriesByDay } from "@/features/journal/lib/feed";
import { totalLabelFor } from "@/features/journal/lib/counts";
import { useTodayDate } from "@/lib/use-today";
import { plainText } from "@/lib/markdown";
import { endOfMonth, startOfMonth, weekday } from "@/lib/dates";
import { useT } from "@/i18n/useT";

/** Назва місяця зі словника: довга форма для заголовка сторінки. */
function formatMonthName(monthIso: string, t: ReturnType<typeof useT>): string {
  const index = Number(monthIso.slice(5, 7)) - 1;
  return t.journal.monthNames[index] ?? monthIso;
}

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
  const [filtersOpen, setFiltersOpen] = React.useState(false);

  const query = useJournalPages(filters);
  const shown = React.useMemo(
    () => (query.data?.pages ?? []).flatMap((page) => page.data),
    [query.data],
  );
  const day = today?.date ?? null;
  const monthStart = filters.from || (day ? startOfMonth(day) : null);
  const monthEnd = filters.to || (day ? endOfMonth(day) : null);
  const summary = useJournalSummary(monthStart, monthEnd);
  const intention = useDayIntent().data ?? null;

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

  /* Місце прокрутки повертаємо після переходу в запис і назад (T-146). */
  const SCROLL_KEY = "ms-journal-scroll";
  React.useEffect(() => {
    if (shown.length === 0) return;
    const saved = Number(window.sessionStorage.getItem(SCROLL_KEY) ?? "0");
    if (!saved) return;
    /* Кілька спроб із кроком 120 мс: браузер і Next відновлюють свою позицію
     * після повернення пізніше, ніж ми, а дані мок-API приходять із затримкою.
     * Спроби обмежені, тож цикл завершується сам. */
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      window.scrollTo(0, saved);
      const reached = Math.abs(window.scrollY - saved) < 4;
      if (reached || attempts >= 8) window.clearInterval(timer);
    }, 120);
    return () => window.clearInterval(timer);
  }, [shown.length]);

  const days = groupEntriesByDay(shown, day);
  const hasFilters = Object.values(filters).some(Boolean);
  const lastPage = query.data?.pages.at(-1);
  const total = lastPage?.meta.total ?? shown.length;
  const totalLabel = totalLabelFor(total, t.journal);

  const monthLabel = (day ?? filters.from ?? summary.data?.from ?? "").slice(0, 7);
  const monthName = monthLabel ? formatMonthName(monthLabel, t) : t.journal.title;
  const summaryData = summary.data;

  return (
    <div className="ms-stack">
      <SetPageTitle title={t.journal.title} />
      <header className="ms-hero">
        <p className="ms-eyebrow">{t.journal.title}</p>
        <div className="ms-hero-row">
          <h1 className="ms-title">{monthName}</h1>
          <div className="ms-inline">
            <Segment
              label={t.journal.title}
              value={pathname === "/journal/summary" ? "summary" : "feed"}
              onChange={(value) => router.push(value === "summary" ? "/journal/summary" : "/journal")}
              items={[
                { value: "feed", label: t.journal.feed },
                { value: "summary", label: t.journal.summary },
              ]}
            />
            <Button asChild size="md">
              <Link href="/journal/new">
                <Plus aria-hidden="true" className="size-4" strokeWidth={1.5} />
                {t.journal.newEntry}
              </Link>
            </Button>
          </div>
        </div>
        <p className="ms-lead">{hasFilters || query.data ? `${t.journal.subtitle} · ${totalLabel}` : t.journal.subtitle}</p>
      </header>

      <div className="ms-inline">
        <Button size="sm" variant="secondary" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
          {t.journal.filters}
        </Button>
        {summaryData ? (
          <>
            <span className="ms-chip" aria-hidden="true">
              {t.journal.mood} {summaryData.mood_avg ?? "—"}
            </span>
            {summaryData.top_tags.slice(0, 4).map((item) => (
              <Chip
                key={item.tag}
                pressed={filters.tag === item.tag}
                onClick={() => setFilters({ tag: filters.tag === item.tag ? "" : item.tag })}
              >
                #{item.tag}
              </Chip>
            ))}
          </>
        ) : null}
      </div>

      <div className="ms-grid ms-split">
        <aside className="hidden flex-col gap-4 lg:flex" aria-label={t.journal.filters}>
          <Card>
            <FiltersPanel
              idPrefix="d"
              filters={filters}
              search={search}
              onSearch={setSearch}
              onChange={setFilters}
              onReset={() => {
                setSearch("");
                router.replace(pathname, { scroll: false });
              }}
              month={(filters.from || day || "").slice(0, 7)}
              marked={summaryData?.days_with_entries.map((item) => item.date) ?? []}
              day={day}
            />
          </Card>
        </aside>

        <div className="ms-stack">
          {summaryData ? (
            <Card variant="quiet">
              <div className="ms-grid ms-cols-3">
                <div className="ms-stat">
                  <span className="ms-num">{summaryData.entries_count}</span>
                  <span className="ms-small">{t.journal.monthEntries}</span>
                </div>
                <div className="ms-stat">
                  <span className="ms-num">{summaryData.days_with_entries.length}</span>
                  <span className="ms-small">{t.journal.monthDays}</span>
                </div>
                <div className="ms-stat">
                  <span className="ms-num">{summaryData.words_count}</span>
                  <span className="ms-small">{t.journal.monthWords}</span>
                </div>
              </div>
            </Card>
          ) : null}

          {query.isLoading ? (
            <div className="ms-stack ms-stack--tight">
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
              <section key={group.date} className="ms-card">
                <div className="ms-day">
                  <div className="ms-day-date">
                    {Number(group.date.slice(8, 10))}
                    <small>
                      {group.labelKey === "today"
                        ? t.common.today
                        : group.labelKey === "yesterday"
                          ? t.journal.dayYesterday
                          : t.journal.weekdayFull[weekday(group.date) - 1] ?? ""}
                    </small>
                  </div>
                  <div>
                    {group.labelKey === "today" && intention ? (
                      <p className="ms-small" data-testid="feed-intent">
                        <span className="ms-eyebrow">{t.journal.dayIntent}</span> {intention.body_md}
                      </p>
                    ) : null}
                    {group.entries.map((entry) => (
                      <article key={entry.id} className="ms-entry" data-entry-card="">
                        <div className="ms-inline">
                          <Badge tone="accent">{t.journal.kindsLabels[entry.kind]}</Badge>
                          {entry.mood ? <Badge tone="moon">{t.journal.moodOptions[entry.mood - 1]}</Badge> : null}
                          <span className="ms-small">
                            {entry.ai_access === "none" ? t.privacy.aiAccess.none : t.privacy.aiAccess.summary}
                          </span>
                        </div>
                        <Link href={`/journal/${entry.id}`} onClick={() => window.sessionStorage.setItem(SCROLL_KEY, String(window.scrollY))}>
                          {entry.title ? <h3 className="ms-entry-title">{entry.title}</h3> : null}
                          <p className="ms-text line-clamp-3">{plainText(entry.body_md)}</p>
                        </Link>
                        {entry.tags.length > 0 ? (
                          <div className="ms-inline">
                            {entry.tags.map((tag) => (
                              <span key={tag} className="ms-small">
                                #{tag}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            ))
          )}

          {query.hasNextPage ? (
            <Button
              variant="secondary"
              size="md"
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            >
              {t.journal.showMore}
            </Button>
          ) : null}
        </div>
      </div>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="left" className="w-[min(90vw,22rem)]">
          <SheetTitle>{t.journal.filters}</SheetTitle>
          <FiltersPanel
            idPrefix="m"
            filters={filters}
            search={search}
            onSearch={setSearch}
            onChange={setFilters}
            onReset={() => {
              setSearch("");
              router.replace(pathname, { scroll: false });
            }}
            month={(filters.from || day || "").slice(0, 7)}
            marked={summaryData?.days_with_entries.map((item) => item.date) ?? []}
            day={day}
          />
        </SheetContent>
      </Sheet>
    </div>
  );
}
