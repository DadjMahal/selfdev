"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { useRegistry } from "@/lib/registry-context";
import { usePageTitle } from "@/lib/page-title";
import { useT } from "@/i18n/useT";

export function Breadcrumbs() {
  const t = useT();
  const pathname = usePathname();
  const registry = useRegistry();
  const pageTitle = usePageTitle();

  // Вкладені сторінки (`/growth/habits`, `/journal/new`) теж отримують свій модуль.
  const entry = registry.moduleForPath(pathname);
  const world = entry ? registry.worldById(entry.world) : undefined;
  const onModuleRoot = entry ? pathname === entry.route : false;

  const leaf = pageTitle
    ? pageTitle
    : entry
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
        {entry ? (
          <li className="flex min-w-0 items-center gap-1">
            <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-fg-muted" strokeWidth={1.5} />
            {onModuleRoot ? (
              <span aria-current="page" className="truncate px-1 text-fg">
                {entry.title_uk}
              </span>
            ) : (
              <Link href={entry.route} className="truncate rounded-sm px-1 hover:text-fg">
                {entry.title_uk}
              </Link>
            )}
          </li>
        ) : null}
        {entry && !onModuleRoot ? (
          <li className="flex min-w-0 items-center gap-1">
            <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-fg-muted" strokeWidth={1.5} />
            <span aria-current="page" className="truncate px-1 text-fg">
              {leaf}
            </span>
          </li>
        ) : null}
      </ol>
    </nav>
  );
}
