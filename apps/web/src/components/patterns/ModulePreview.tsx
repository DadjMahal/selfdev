import Link from "next/link";
import { ArrowUpRight, Bot } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { SectionHeading } from "@/components/patterns/PageHeader";
import { WorldSign, isWorldId } from "@/components/worlds/WorldSign";
import { registry } from "@/lib/registry";
import type { Module } from "@/lib/registry";
import { getDictionary } from "@/i18n";

/**
 * Сторінка-заглушка модуля: знак світу, призначення, перелік можливостей із реєстру,
 * позначки спринту інтерфейсу та етапу даних, агенти, сусідні модулі світу.
 * Виглядає як обіцянка, а не як помилка (docs/02-design.md, шаблон 4).
 */
export function ModulePreview({ entry }: { entry: Module }) {
  const t = getDictionary();
  const world = registry.worldById(entry.world);
  const neighbours = registry.neighboursOf(entry.id);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <WorldSign
                world={isWorldId(entry.world) ? entry.world : "self"}
                size={20}
                className="text-accent"
              />
              {t.preview.purpose}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="measure text-base text-fg-secondary">{entry.purpose_uk}</p>
          </CardContent>
        </Card>

        <Card className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs uppercase tracking-wide text-fg-muted">
              {t.preview.interfaceSprint}
            </span>
            <div className="flex items-center gap-2">
              <Badge tone="accent">{entry.ui_sprint}</Badge>
              <span className="text-sm text-fg-secondary">
                {registry.uiSprints[entry.ui_sprint] ?? ""}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs uppercase tracking-wide text-fg-muted">{t.preview.dataStage}</span>
            <div className="flex items-center gap-2">
              <Badge tone="moon">{entry.backend_stage}</Badge>
              <span className="text-sm text-fg-secondary">
                {registry.backendStages[entry.backend_stage] ?? ""}
              </span>
            </div>
          </div>
          {entry.beyond_tz ? <Badge tone="warning">{t.preview.beyondTz}</Badge> : null}
          <div className="flex flex-col gap-1">
            <span className="text-xs uppercase tracking-wide text-fg-muted">{t.preview.tzSections}</span>
            <span className="font-mono text-sm text-fg-secondary">
              {entry.tz_sections.join(", ")}
            </span>
          </div>
        </Card>
      </div>

      <section className="flex flex-col gap-3">
        <SectionHeading title={t.preview.features} />
        <ul className="grid gap-2 sm:grid-cols-2">
          {entry.features_uk.map((feature) => (
            <li
              key={feature}
              className="flex items-start gap-2 rounded-md border border-line bg-surface p-3 text-sm text-fg-secondary"
            >
              <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
              {feature}
            </li>
          ))}
        </ul>
      </section>

      {entry.ai_agents.length > 0 ? (
        <section className="flex flex-col gap-3">
          <SectionHeading title={t.preview.agents} level={3} />
          <div className="flex flex-wrap gap-2">
            {entry.ai_agents.map((agent) => (
              <Badge key={agent} tone="violet">
                <Bot aria-hidden="true" className="size-3" strokeWidth={1.5} />
                <span className="font-mono">{agent}</span>
              </Badge>
            ))}
          </div>
        </section>
      ) : null}

      <section className="flex flex-col gap-3">
        <SectionHeading
          title={t.preview.neighbours}
          description={world ? `${t.preview.openWorld}: ${world.title_uk}` : undefined}
          level={3}
        />
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {neighbours.map((neighbour) => (
            <li key={neighbour.id}>
              <Link
                href={neighbour.route}
                className="flex min-h-11 items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 text-sm text-fg-secondary hover:border-line-strong hover:text-fg"
              >
                <span className="truncate">{neighbour.title_uk}</span>
                <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
