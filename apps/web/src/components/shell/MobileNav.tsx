"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, LayoutGrid, Menu, NotebookPen, Sparkles, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/useT";
import { useRegistry } from "@/lib/registry-context";
import { WorldSign, isWorldId } from "@/components/worlds/WorldSign";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/Sheet";
import { useShellUi } from "@/components/shell/ShellProvider";

const items = [
  { route: "/today", icon: LayoutGrid, labelKey: "navToday" as const },
  { route: "/journal", icon: NotebookPen, labelKey: "navJournal" as const },
  { route: "/growth", icon: TrendingUp, labelKey: "navGrowth" as const },
] as const;

export function MobileNav() {
  const t = useT();
  const pathname = usePathname();
  const { openCapture } = useShellUi();
  const registry = useRegistry();
  const activeModule = registry.moduleForPath(pathname);
  const [menuOpen, setMenuOpen] = React.useState(false);

  return (
    <>
      <nav
        aria-label={t.shell.mobileNav}
        className="fixed inset-x-0 bottom-0 z-30 flex items-stretch justify-between border-t border-line bg-surface px-2 pb-1 lg:hidden"
      >
        {items.slice(0, 2).map((item) => (
          <MobileItem
            key={item.route}
            route={item.route}
            icon={item.icon}
            labelKey={item.labelKey}
            active={activeModule?.route === item.route}
          />
        ))}

        <button
          type="button"
          onClick={openCapture}
          aria-label={t.shell.quickCapture}
          className="mx-1 -mt-4 inline-flex size-14 items-center justify-center self-center rounded-full bg-accent text-on-accent shadow-md"
        >
          <Sparkles aria-hidden="true" className="size-5" strokeWidth={1.5} />
        </button>

        <MobileItem
          route={items[2].route}
          icon={items[2].icon}
          labelKey={items[2].labelKey}
          active={activeModule?.route === items[2].route}
        />

        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs text-fg-secondary"
        >
          <Menu aria-hidden="true" className="size-5" strokeWidth={1.5} />
          {t.shell.mobileMenu}
        </button>
      </nav>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="bottom" aria-describedby="mobile-menu-description">
          <SheetTitle>{t.shell.sidebarLabel}</SheetTitle>
          <SheetDescription id="mobile-menu-description">{t.shell.worldsLabel}</SheetDescription>
          <div className="flex flex-col gap-4">
            {registry.worldsWithModules().map(({ world, modules }) => (
              <section key={world.id} className="flex flex-col gap-1">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wide text-fg-muted">
                  <WorldSign world={isWorldId(world.id) ? world.id : "self"} size={14} />
                  {world.title_uk}
                </p>
                <ul className="grid grid-cols-2 gap-1">
                  {modules.map((module) => (
                    <li key={module.id}>
                      <Link
                        href={module.route}
                        onClick={() => setMenuOpen(false)}
                        aria-current={activeModule?.id === module.id ? "page" : undefined}
                        className={cn(
                          "flex min-h-11 items-center rounded-md px-2 text-sm",
                          activeModule?.id === module.id
                            ? "bg-surface text-fg"
                            : "text-fg-secondary hover:bg-surface",
                        )}
                      >
                        <span className="truncate">{module.title_uk}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            <Link
              href="/map"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-11 items-center gap-2 rounded-md border border-line px-3 text-sm text-fg"
            >
              <BookOpen aria-hidden="true" className="size-4" strokeWidth={1.5} />
              {t.shell.navMap}
            </Link>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function MobileItem({
  route,
  icon: Icon,
  labelKey,
  active,
}: {
  route: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  labelKey: "navToday" | "navJournal" | "navGrowth";
  active: boolean;
}) {
  const t = useT();
  return (
    <Link
      href={route}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-md text-xs",
        active ? "text-fg" : "text-fg-secondary",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-x-4 top-0 h-0.5 rounded-full",
          active ? "bg-accent" : "bg-transparent",
        )}
      />
      <Icon aria-hidden="true" className="size-5" strokeWidth={active ? 2 : 1.5} />
      <span className={active ? "font-medium" : undefined}>{t.shell[labelKey]}</span>
    </Link>
  );
}
