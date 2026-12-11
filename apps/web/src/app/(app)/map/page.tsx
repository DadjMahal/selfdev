import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { registry } from "@/lib/registry";
import { PageHeader } from "@/components/patterns/PageHeader";
import { StatCard } from "@/components/patterns/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { WorldSign, isWorldId } from "@/components/worlds/WorldSign";
import { IMPLEMENTED_MODULE_IDS, isImplemented } from "@/lib/implemented";
import { getDictionary } from "@/i18n";

export function generateMetadata(): Metadata {
  return { title: getDictionary().map.title };
}

export default function MapPage() {
  const t = getDictionary();
  const groups = registry.worldsWithModules();
  const totalModules = registry.modules.length;
  const readyCount = IMPLEMENTED_MODULE_IDS.length;
  const beyondCount = registry.modules.filter((entry) => entry.beyond_tz).length;

  return (
    <div className="flex flex-col gap-7">
      <PageHeader
        eyebrow={<span className="font-mono text-xs">/map</span>}
        title={t.map.title}
        description={t.map.subtitle}
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link href="/changes">{t.changes.title}</Link>
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label={t.map.worldsTotal}
          value={registry.worlds.length}
          hint={registry.worlds.map((world) => world.title_uk).join(", ")}
        />
        <StatCard
          label={t.map.modulesTotal}
          value={totalModules}
          hint={
            beyondCount > 0
              ? `${t.map.beyondHint}: ${beyondCount}`
              : t.map.noBeyondHint
          }
        />
        <StatCard
          label={t.map.readyTotal}
          value={`${readyCount} ${t.map.readyOf} ${totalModules}`}
          hint={t.map.readyHint}
        />
      </div>

      <div className="flex flex-col gap-7">
        {groups.map(({ world, modules }) => (
          <section key={world.id} className="flex flex-col gap-3" aria-labelledby={`world-${world.id}`}>
            <div className="flex flex-wrap items-center gap-2 border-b border-line pb-2">
              <WorldSign
                world={isWorldId(world.id) ? world.id : "self"}
                size={20}
                className="text-accent"
              />
              <h2 id={`world-${world.id}`} className="font-display text-2xl leading-snug text-fg">
                {world.title_uk}
              </h2>
              <span className="text-sm text-fg-secondary">{world.subtitle_uk}</span>
              <Badge tone="neutral" className="ml-auto">
                {modules.length} {t.shell.modulesCount}
              </Badge>
            </div>

            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {modules.map((entry) => (
                <li key={entry.id}>
                  <Link
                    href={entry.route}
                    className="flex h-full min-h-11 flex-col gap-2 rounded-lg border border-line bg-surface p-4 hover:border-line-strong"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-display text-lg leading-snug text-fg">
                        {entry.title_uk}
                      </span>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="mt-1 size-4 shrink-0 text-fg-muted"
                        strokeWidth={1.5}
                      />
                    </div>
                    <p className="text-sm text-fg-secondary">{entry.purpose_uk}</p>
                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                      <Badge tone={isImplemented(entry.id) ? "success" : "neutral"}>
                        {isImplemented(entry.id) ? t.map.ready : t.map.stub}
                      </Badge>
                      <Badge tone="accent">
                        {t.preview.interfaceSprint}: {entry.ui_sprint}
                      </Badge>
                      <Badge tone="moon">
                        {t.preview.dataStage}: {entry.backend_stage}
                      </Badge>
                      {entry.beyond_tz ? <Badge tone="warning">{t.preview.beyondTz}</Badge> : null}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
