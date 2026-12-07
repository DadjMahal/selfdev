"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { useRegistry } from "@/lib/registry-context";
import { useT } from "@/i18n/useT";

export function Breadcrumbs() {
  const t = useT();
  const pathname = usePathname();
  const registry = useRegistry();
  const entry = registry.moduleByRoute(pathname);
  const world = entry ? registry.worldById(entry.world) : undefined;

  const leaf = entry
    ? entry.title_uk
    : pathname === "/map"
      ? t.map.title
      : pathname.startsWith("/design")
        ? t.design.title
        : t.errors.notFoundTitle;

  return (
    <nav aria-label={t.shell.breadcrumbsLabel} className="min-w-0">
      <ol className="flex items-center gap-1 text-sm text-fg-secondary">
        <li className="shrink-0">
          <Link href="/today" className="rounded-sm px-1 hover:text-fg">
            {t.common.appName}
          </Link>
        </li>
        {world ? (
          <li className="flex min-w-0 items-center gap-1">
            <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-fg-muted" strokeWidth={1.5} />
            <span className="shrink-0 px-1">{world.title_uk}</span>
          </li>
        ) : null}
        <li className="flex min-w-0 items-center gap-1">
          <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-fg-muted" strokeWidth={1.5} />
          <span aria-current="page" className="truncate px-1 text-fg">
            {leaf}
          </span>
        </li>
      </ol>
    </nav>
  );
}
