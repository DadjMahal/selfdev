"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SubNav } from "@/components/patterns/F1";
import { PageHeader } from "@/components/patterns/PageHeader";
import { EmptyState, ErrorState } from "@/components/patterns/States";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/Sheet";
import { Skeleton } from "@/components/ui/Skeleton";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import { useDayIntent, useJournalPages, useJournalSummary } from "@/features/journal/api";
import { FiltersPanel } from "@/features/journal/FiltersPanel";
import { groupEntriesByDay } from "@/features/journal/lib/feed";
import { totalLabelFor } from "@/features/journal/lib/counts";
import { useTodayDate } from "@/lib/use-today";
import { plainText } from "@/lib/markdown";
import { endOfMonth, formatDayMonth, startOfMonth } from "@/lib/dates";
import { useT } from "@/i18n/useT";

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

  return (
    <div className="flex flex-col gap-6">
      <SetPageTitle title={t.journal.title} />
      <PageHeader
        title={t.journal.title}
        description={
          hasFilters || query.data ? `${t.journal.subtitle} · ${totalLabel}` : t.journal.subtitle
        }
        actions={
          <div className="flex items-center gap-2">
            <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
              <SheetTrigger asChild>
                <Button size="sm" variant="ghost" className="lg:hidden">
                  {t.journal.filters}
                </Button>
              </SheetTrigger>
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
                  marked={summary.data?.days_with_entries.map((item) => item.date) ?? []}
                  day={day}
                />
              </SheetContent>
            </Sheet>
            <Button asChild size="sm">
              <Link href="/journal/new">{t.journal.newEntry}</Link>
            </Button>
          </div>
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
        <aside className="hidden flex-col gap-4 lg:flex lg:w-72 lg:shrink-0">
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
            marked={summary.data?.days_with_entries.map((item) => item.date) ?? []}
            day={day}
          />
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
                {group.labelKey === "today" && intention ? (
                  <p className="text-sm text-fg-secondary" data-testid="feed-intent">
                    <span className="text-fg-muted">{t.journal.dayIntent}: </span>
                    {intention.body_md}
                  </p>
                ) : null}
                <ul className="flex flex-col gap-2">
                  {group.entries.map((entry) => (
                    <li key={entry.id} data-entry-card="">
                      <Link
                        href={`/journal/${entry.id}`}
                        onClick={() => window.sessionStorage.setItem(SCROLL_KEY, String(window.scrollY))}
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
