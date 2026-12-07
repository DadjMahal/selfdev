"use client";

import { LogOut, Search, Settings, Sparkles, User } from "lucide-react";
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

export function Topbar() {
  const t = useT();
  const { openPalette, openCapture, openAi } = useShellUi();

  return (
    <header className="sticky top-0 z-30 flex shell-topbar items-center gap-3 border-b border-line bg-canvas/95 px-4 backdrop-blur">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Breadcrumbs />
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={openPalette}
          className="hidden min-h-11 items-center gap-2 rounded-md border border-line bg-surface px-3 text-sm text-fg-secondary hover:text-fg md:flex"
        >
          <Search aria-hidden="true" className="size-4" strokeWidth={1.5} />
          <span>{t.shell.searchButton}</span>
          <kbd className="rounded-sm border border-line px-1 font-mono text-xs text-fg-muted">
            {t.shell.searchHint}
          </kbd>
        </button>
        <IconButton label={t.shell.searchButton} size="sm" onClick={openPalette} className="md:hidden">
          <Search aria-hidden="true" className="size-4" strokeWidth={1.5} />
        </IconButton>

        <IconButton label={t.shell.quickCapture} size="sm" onClick={openCapture} className="text-accent">
          <Sparkles aria-hidden="true" className="size-4" strokeWidth={1.5} />
        </IconButton>

        <ThemeToggle />

        <IconButton label={t.shell.aiPanel} size="sm" onClick={openAi}>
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
            <DropdownMenuItem disabled>
              <LogOut aria-hidden="true" className="size-4" strokeWidth={1.5} />
              {t.shell.signOut}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
