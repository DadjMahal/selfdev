"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, Map as MapIcon, Minimize2, Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/useT";
import { useRegistry } from "@/lib/registry-context";
import { WorldSign, isWorldId } from "@/components/worlds/WorldSign";
import { IconButton } from "@/components/ui/IconButton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/Data";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";

const COLLAPSED_KEY = "ms-sidebar-collapsed";
const WORLDS_KEY = "ms-sidebar-worlds";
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
  return window.localStorage.getItem(COLLAPSED_KEY) === "1";
}

/**
 * Згорнуті світи зберігаються як перелік id. Порожнє значення = жодного вибору:
 * тоді розгорнуті «Я» і світ поточної сторінки.
 */
function readCollapsedWorlds(): string {
  return window.localStorage.getItem(WORLDS_KEY) ?? "-";
}

function writeWorlds(value: string): void {
  window.localStorage.setItem(WORLDS_KEY, value);
  window.dispatchEvent(new Event(SIDEBAR_EVENT));
}

function toggleCollapsed(value: boolean): void {
  window.localStorage.setItem(COLLAPSED_KEY, value ? "1" : "0");
  window.dispatchEvent(new Event(SIDEBAR_EVENT));
}

export function Sidebar() {
  const t = useT();
  const pathname = usePathname();
  const collapsed = React.useSyncExternalStore(subscribeSidebar, readCollapsed, () => false);
  const worldsState = React.useSyncExternalStore(subscribeSidebar, readCollapsedWorlds, () => "-");
  const registry = useRegistry();
  const activeModule = registry.moduleForPath(pathname);
  const activeWorld = activeModule?.world ?? "self";

  const collapsedWorlds = React.useMemo(() => {
    if (worldsState === "-") return null;
    return new Set(worldsState.split(",").filter(Boolean));
  }, [worldsState]);

  const isExpanded = (worldId: string): boolean => {
    if (collapsedWorlds === null) return worldId === "self" || worldId === activeWorld;
    return !collapsedWorlds.has(worldId);
  };

  const toggleWorld = (worldId: string): void => {
    const base = collapsedWorlds ?? new Set([...registry.worlds.map((world) => world.id)].filter((id) => !isExpanded(id)));
    const next = new Set(base);
    if (next.has(worldId)) next.delete(worldId);
    else next.add(worldId);
    writeWorlds([...next].join(","));
  };

  const allExpanded = collapsedWorlds !== null && collapsedWorlds.size === 0;
  const toggleAll = (): void => {
    if (allExpanded) {
      writeWorlds(registry.worlds.map((world) => world.id).join(","));
    } else {
      writeWorlds("");
    }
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
          onClick={() => toggleCollapsed(!collapsed)}
          className="text-fg-muted"
        >
          {collapsed ? (
            <ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
          ) : (
            <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={1.5} />
          )}
        </IconButton>
      </div>

      {collapsed ? (
        <nav aria-label={t.shell.worldsLabel} className="flex flex-1 flex-col items-center gap-1 p-2">
          {registry.worldsWithModules().map(({ world }) => {
            const sign = isWorldId(world.id) ? world.id : "self";
            return (
              <DropdownMenu key={world.id}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        aria-label={world.title_uk}
                        className={cn(
                          "shell-nav-item flex w-11 items-center justify-center rounded-md hover:bg-surface",
                          world.id === activeWorld ? "bg-elevated text-fg" : "text-fg-secondary",
                        )}
                      >
                        <WorldSign world={sign} size={18} />
                      </button>
                    </DropdownMenuTrigger>
                  </TooltipTrigger>
                  <TooltipContent side="right">{world.title_uk}</TooltipContent>
                </Tooltip>
                <DropdownMenuContent side="right" align="start" className="min-w-52">
                  <DropdownMenuLabel>{world.title_uk}</DropdownMenuLabel>
                  {registry.modulesOfWorld(world.id).map((module) => (
                    <DropdownMenuItem key={module.id} asChild>
                      <Link href={module.route} aria-current={activeModule?.id === module.id ? "page" : undefined}>
                        {module.title_uk}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            );
          })}
        </nav>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 px-3 py-1.5">
            <span className="text-xs uppercase tracking-wide text-fg-muted">{t.shell.worldsLabel}</span>
            <button
              type="button"
              onClick={toggleAll}
              className="inline-flex items-center gap-1 rounded-sm px-1 text-xs text-fg-muted hover:text-fg"
            >
              {allExpanded ? (
                <Minimize2 aria-hidden="true" className="size-3" strokeWidth={1.5} />
              ) : (
                <Maximize2 aria-hidden="true" className="size-3" strokeWidth={1.5} />
              )}
              {allExpanded ? t.shell.collapseAll : t.shell.expandAll}
            </button>
          </div>

          <nav aria-label={t.shell.worldsLabel} className="shell-nav-scroll flex-1 overflow-y-auto px-2 pb-2">
            <ul className="flex flex-col gap-1">
              {registry.worldsWithModules().map(({ world, modules }) => {
                const sign = isWorldId(world.id) ? world.id : "self";
                const expanded = isExpanded(world.id);
                return (
                  <li key={world.id} className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => toggleWorld(world.id)}
                      aria-expanded={expanded}
                      aria-label={world.title_uk}
                      className="flex shell-nav-item items-center gap-2 rounded-md px-2 text-left text-xs uppercase tracking-wide text-fg-muted hover:bg-surface hover:text-fg"
                    >
                      <ChevronDown
                        aria-hidden="true"
                        className={cn("size-3.5 shrink-0 transition-transform", !expanded && "-rotate-90")}
                        strokeWidth={1.5}
                      />
                      <WorldSign world={sign} size={16} />
                      <span className="flex-1 truncate" title={world.subtitle_uk}>
                        {world.title_uk}
                      </span>
                      <span aria-hidden="true" className="tabular-nums">
                        {modules.length}
                      </span>
                      <span className="sr-only">{`${modules.length} ${t.shell.modulesCount}`}</span>
                    </button>
                    {expanded ? (
                      <ul className="flex flex-col gap-0.5">
                        {modules.map((module) => {
                          const active = activeModule?.id === module.id;
                          return (
                            <li key={module.id}>
                              <Link
                                href={module.route}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                  "flex shell-nav-item items-center gap-2 rounded-md pl-7 pr-2 text-sm",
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
                                <span className="truncate">{module.title_uk}</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </nav>
        </>
      )}

      <div className="border-t border-line p-2">
        <Link
          href="/map"
          className={cn(
            "flex shell-nav-item items-center gap-2 rounded-md px-2 text-sm text-fg-secondary hover:bg-surface hover:text-fg",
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
