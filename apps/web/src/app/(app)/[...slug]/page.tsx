import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { registry } from "@/lib/registry";
import { PageHeader } from "@/components/patterns/PageHeader";
import { ModulePreview } from "@/components/patterns/ModulePreview";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import { WorldSign, isWorldId } from "@/components/worlds/WorldSign";
import { Badge } from "@/components/ui/Badge";
import { getDictionary } from "@/i18n";

interface RouteParams {
  params: Promise<{ slug?: string[] }>;
}

function resolveRoute(slug?: string[]): string {
  return "/" + (slug ?? []).join("/");
}

export async function generateMetadata({ params }: RouteParams): Promise<Metadata> {
  const entry = registry.moduleByRoute(resolveRoute((await params).slug));
  return { title: entry?.title_uk ?? getDictionary().errors.notFoundTitle };
}

export default async function ModulePage({ params }: RouteParams) {
  const entry = registry.moduleByRoute(resolveRoute((await params).slug));
  if (!entry) notFound();
  const t = getDictionary();
  const world = registry.worldById(entry.world);

  return (
    <div className="flex flex-col gap-6">
      <SetPageTitle title={entry.title_uk} />
      <PageHeader
        eyebrow={
          <>
            <WorldSign world={isWorldId(entry.world) ? entry.world : "self"} size={16} />
            <span>{world?.title_uk}</span>
          </>
        }
        title={entry.title_uk}
        description={entry.purpose_uk}
        actions={
          <Badge tone="accent">
            {t.preview.interfaceSprint}: {entry.ui_sprint}
          </Badge>
        }
      />
      <ModulePreview entry={entry} />
    </div>
  );
}
