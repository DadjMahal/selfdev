import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/patterns/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { CHANGES, type ChangeEntry } from "@/i18n/changes";
import { getDictionary } from "@/i18n";
import { formatDateShort } from "@/i18n/format";
import { countLabel } from "@/i18n/format";

export function generateMetadata(): Metadata {
  return { title: getDictionary().changes.title };
}

/*
 * Службова сторінка «Що нового» (T-141, T-204): записи згруповані за спринтами.
 * Спринти йдуть від найновішого, усередині — від найновішої дати.
 */
interface SprintGroup {
  sprint: string;
  newest: string;
  entries: ChangeEntry[];
}

function groupBySprint(entries: readonly ChangeEntry[]): SprintGroup[] {
  const groups = new Map<string, SprintGroup>();
  for (const entry of entries) {
    const group = groups.get(entry.sprint) ?? { sprint: entry.sprint, newest: entry.date, entries: [] };
    group.entries.push(entry);
    if (entry.date > group.newest) group.newest = entry.date;
    groups.set(entry.sprint, group);
  }
  return [...groups.values()]
    .map((group) => ({
      ...group,
      entries: [...group.entries].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    }))
    .sort((a, b) => (a.newest < b.newest ? 1 : a.newest > b.newest ? -1 : 0));
}

export default function ChangesPage() {
  const t = getDictionary();
  const groups = groupBySprint(CHANGES);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={<span className="font-mono text-xs">/changes</span>}
        title={t.changes.title}
        description={t.changes.subtitle}
      />

      {groups.map((group) => (
        <section key={group.sprint} className="flex flex-col gap-3" aria-labelledby={`sprint-${group.sprint}`}>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={`sprint-${group.sprint}`} className="font-display text-lg text-fg">
              {group.sprint}
            </h2>
            <Badge tone="neutral" data-testid={`sprint-count-${group.sprint}`}>
              {countLabel(group.entries.length, t.changes.entriesForms)}
            </Badge>
          </div>

          <ol className="flex list-none flex-col gap-4">
            {group.entries.map((entry) => (
              <li key={`${entry.task}-${entry.title}`}>
                <Card>
                  <CardHeader>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="accent">{entry.task}</Badge>
                      <span className="font-mono text-xs text-fg-muted">{formatDateShort(entry.date)}</span>
                    </div>
                    <CardTitle>{entry.title}</CardTitle>
                    <CardDescription>{entry.summary}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs uppercase tracking-wide text-fg-muted">{t.changes.steps}</p>
                    <ul className="flex list-disc flex-col gap-1 pl-4 text-sm text-fg-secondary">
                      {entry.steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ul>
                  </CardContent>
                  <CardFooter>
                    <Button asChild variant="secondary" size="sm">
                      <Link href={entry.href}>{t.common.open}</Link>
                    </Button>
                  </CardFooter>
                </Card>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
