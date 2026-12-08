"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight, Map as MapIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/useT";
import { useRegistry } from "@/lib/registry-context";
import { WorldSign, isWorldId } from "@/components/worlds/WorldSign";
import { IconButton } from "@/components/ui/IconButton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/Data";

const STORAGE_KEY = "ms-sidebar-collapsed";
const SIDEBAR_EVENT = "ms-sidebar-change";

function subscribeSidebar(onChange: () => void): () => void {
  window.addEventListener(SIDEBAR_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(SIDEBAR_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readCollapsed(): boolean {
  return window.localStorage.getItem(STORAGE_KEY) === "1";
}

export function Sidebar() {
  const t = useT();
  const pathname = usePathname();
  const collapsed = React.useSyncExternalStore(subscribeSidebar, readCollapsed, () => false);
  const registry = useRegistry();
  const activeModule = registry.moduleForPath(pathname);

  const toggle = () => {
    window.localStorage.setItem(STORAGE_KEY, readCollapsed() ? "0" : "1");
    window.dispatchEvent(new Event(SIDEBAR_EVENT));
  };

  return (
    <aside
      aria-label={t.shell.sidebarLabel}
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface lg:flex",
        collapsed ? "shell-sidebar-collapsed" : "shell-sidebar",
      )}
    >
      <div className="flex shell-topbar items-center justify-between gap-2 border-b border-line px-3">
        <Link
          href="/today"
          className="flex items-center gap-2 rounded-md px-1 text-fg"
          aria-label={t.common.appName}
        >
          <WorldSign world="self" className="text-accent" />
          {collapsed ? null : (
            <span className="font-display text-lg leading-none">{t.common.appName}</span>
          )}
        </Link>
        <IconButton
          label={collapsed ? t.shell.expand : t.shell.collapse}
          aria-expanded={!collapsed}
          size="sm"
          onClick={toggle}
          className="text-fg-muted"
        >
          {collapsed ? (
            <ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
          ) : (
            <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={1.5} />
          )}
        </IconButton>
      </div>

      <nav aria-label={t.shell.worldsLabel} className="flex-1 overflow-y-auto p-2">
        <ul className="flex flex-col gap-3">
          {registry.worldsWithModules().map(({ world, modules }) => {
            const sign = isWorldId(world.id) ? world.id : "self";
            return (
              <li key={world.id} className="flex flex-col gap-1">
                <div
                  className={cn(
                    "flex items-center gap-2 px-2 text-xs uppercase tracking-wide text-fg-muted",
                    collapsed && "justify-center px-0",
                  )}
                >
                  <WorldSign world={sign} size={16} />
                  {collapsed ? null : (
                    <span title={world.subtitle_uk}>
                      {world.title_uk} · {modules.length}
                    </span>
                  )}
                </div>
                <ul className="flex flex-col gap-0.5">
                  {modules.map((module) => {
                    const active = activeModule?.id === module.id;
                    const link = (
                      <Link
                        href={module.route}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-11 items-center gap-2 rounded-md px-2 text-sm",
                          collapsed && "justify-center px-0",
                          active
                            ? "bg-elevated text-fg"
                            : "text-fg-secondary hover:bg-surface hover:text-fg",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-1.5 shrink-0 rounded-full",
                            active ? "bg-accent" : "bg-line-strong",
                          )}
                        />
                        {collapsed ? null : <span className="truncate">{module.title_uk}</span>}
                      </Link>
                    );
                    return (
                      <li key={module.id}>
                        {collapsed ? (
                          <Tooltip>
                            <TooltipTrigger asChild>{link}</TooltipTrigger>
                            <TooltipContent side="right">{module.title_uk}</TooltipContent>
                          </Tooltip>
                        ) : (
                          link
                        )}
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-line p-2">
        <Link
          href="/map"
          className={cn(
            "flex min-h-11 items-center gap-2 rounded-md px-2 text-sm text-fg-secondary hover:bg-surface hover:text-fg",
            collapsed && "justify-center px-0",
          )}
          aria-label={t.shell.navMap}
        >
          <MapIcon aria-hidden="true" className="size-4" strokeWidth={1.5} />
          {collapsed ? null : <span>{t.shell.navMap}</span>}
        </Link>
      </div>
    </aside>
  );
}
