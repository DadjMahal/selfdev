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
import { CHANGES } from "@/i18n/changes";
import { getDictionary } from "@/i18n";
import { formatDateShort } from "@/i18n/format";

export function generateMetadata(): Metadata {
  return { title: getDictionary().changes.title };
}

/*
 * Службова сторінка «Що нового» (T-141): що з'явилось і як це спробувати.
 * Поза реєстром модулів, як /design: власник має бачити її завжди.
 * Записи йдуть від найновіших; адреси перевіряє changes.test.ts.
 */
export default function ChangesPage() {
  const t = getDictionary();
  const entries = [...CHANGES].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={<span className="font-mono text-xs">/changes</span>}
        title={t.changes.title}
        description={t.changes.subtitle}
      />
      <ol className="flex list-none flex-col gap-4">
        {entries.map((entry) => (
          <li key={`${entry.task}-${entry.title}`}>
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="accent">{entry.task}</Badge>
                  <span className="font-mono text-xs text-fg-muted">
                    {formatDateShort(entry.date)}
                  </span>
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
    </div>
  );
}
