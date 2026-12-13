"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChartLine, ChevronLeft, LogOut, Map as MapIcon, Search, Settings, Sparkles, User } from "lucide-react";
import { useT } from "@/i18n/useT";
import { IconButton } from "@/components/ui/IconButton";
import { Avatar } from "@/components/ui/Data";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { Breadcrumbs } from "@/components/shell/Breadcrumbs";
import { useShellUi } from "@/components/shell/ShellProvider";
import { useRegistry } from "@/lib/registry-context";
import { usePageTitle } from "@/lib/page-title";
import { DemoBadge, DemoSection, ResetConfirmDialog } from "@/components/shell/DemoPanel";

export function Topbar() {
  const t = useT();
  const router = useRouter();
  const [resetOpen, setResetOpen] = React.useState(false);
  const pathname = usePathname();
  const registry = useRegistry();
  const pageTitle = usePageTitle();
  const { openPalette, openAi, openCapture } = useShellUi();

  const activeEntry = registry.moduleForPath(pathname);
  // «Вкладеність» — будь-який шлях глибший за корінь модуля («/journal/new», «/growth/habits»).
  const nested = Boolean(activeEntry && pathname !== activeEntry.route);
  const title = pageTitle ?? activeEntry?.title_uk ?? t.common.appName;

  return (
    <header className="ms-top">
      <div className="flex min-w-0 flex-1 items-center gap-1 md:hidden">
        {nested ? (
          <IconButton label={t.common.back} size="sm" onClick={() => router.back()} className="shrink-0">
            <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.5} />
          </IconButton>
        ) : null}
        <span className="min-w-0 truncate text-sm font-medium text-fg" data-testid="topbar-title">
          {title}
        </span>
        <DemoBadge />
      </div>

      <div className="hidden min-w-0 flex-1 items-center gap-2 md:flex">
        <Breadcrumbs />
      </div>

      <div className="ms-top-end">
        <button type="button" onClick={openPalette} className="ms-search hidden md:flex">
          <Search aria-hidden="true" strokeWidth={1.5} />
          <span>{t.shell.searchButton}</span>
          <span className="ms-kbd">{t.shell.searchHint}</span>
        </button>
        <IconButton label={t.shell.searchButton} size="sm" onClick={openPalette} className="md:hidden">
          <Search aria-hidden="true" className="size-4" strokeWidth={1.5} />
        </IconButton>

        <div className="hidden md:block">
          <DemoBadge />
        </div>
        <IconButton label={t.shell.quickCapture} size="sm" onClick={openCapture} className="hidden md:inline-flex">
          <Sparkles aria-hidden="true" className="size-4" strokeWidth={1.5} />
        </IconButton>
        <div className="hidden md:block">
          <ThemeToggle />
        </div>
        <IconButton label={t.shell.aiPanel} size="sm" onClick={openAi} className="hidden md:inline-flex">
          <span className="font-mono text-xs">AI</span>
        </IconButton>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`${t.shell.profileMenu}: ${t.common.initials}`}
              className="ml-1 inline-flex touch-target items-center justify-center rounded-full"
            >
              <Avatar initials={t.common.initials} label={t.shell.profile} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{t.shell.demoAccount}</DropdownMenuLabel>
            <DropdownMenuItem>
              <User aria-hidden="true" className="size-4" strokeWidth={1.5} />
              {t.shell.profile}
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Settings aria-hidden="true" className="size-4" strokeWidth={1.5} />
              {t.shell.settings}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="md:hidden">{t.common.appName}</DropdownMenuLabel>
            <div className="flex items-center justify-between gap-2 px-2 py-1 md:hidden">
              <span className="text-sm text-fg-secondary">{t.themes.label}</span>
              <ThemeToggle />
            </div>
            <DropdownMenuItem className="md:hidden" onSelect={openAi}>
              <Sparkles aria-hidden="true" className="size-4" strokeWidth={1.5} />
              {t.shell.aiPanel}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/progress">
                <ChartLine aria-hidden="true" className="size-4" strokeWidth={1.5} />
                {t.shell.navProgress}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/map">
                <MapIcon aria-hidden="true" className="size-4" strokeWidth={1.5} />
                {t.shell.navMap}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {process.env.NEXT_PUBLIC_DEV_TOOLS === "1" ? (
              <DemoSection onResetRequest={() => setResetOpen(true)} />
            ) : null}
            <DropdownMenuItem disabled>
              <LogOut aria-hidden="true" className="size-4" strokeWidth={1.5} />
              {t.shell.signOut}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {process.env.NEXT_PUBLIC_DEV_TOOLS === "1" ? (
          <ResetConfirmDialog open={resetOpen} onOpenChange={setResetOpen} />
        ) : null}
      </div>
    </header>
  );
}
