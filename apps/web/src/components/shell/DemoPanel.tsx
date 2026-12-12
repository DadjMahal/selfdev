"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n/useT";
import { queryKeys } from "@/lib/api/keys";
import { fetchServiceInfo, resetDemoData } from "@/lib/api/dev";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";

/** Демо-стани моку: сценарій і керований час живе в cookie, тому його бачить сервер. */
const SCENARIO_COOKIE = "mock-scenario";
const NOW_COOKIE = "mock-now";

export type DemoScenario = "default" | "empty" | "error" | "error-write" | "slow";

function writeCookie(name: string, value: string, days = 1): void {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${days * 86400}`;
}

function clearCookie(name: string): void {
  document.cookie = `${name}=; path=/; max-age=0`;
}

function readCookie(name: string): string | null {
  const match = document.cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

function subscribeCookie(onChange: () => void): () => void {
  const id = window.setInterval(onChange, 1500);
  window.addEventListener("focus", onChange);
  return () => {
    window.clearInterval(id);
    window.removeEventListener("focus", onChange);
  };
}

/** Позначка «Демо: порожньо» у верхній панелі (T-109). */
export function useDemoState(): { scenario: string | null; now: string | null } {
  const scenario = React.useSyncExternalStore(
    subscribeCookie,
    () => readCookie(SCENARIO_COOKIE),
    () => null,
  );
  const now = React.useSyncExternalStore(
    subscribeCookie,
    () => readCookie(NOW_COOKIE),
    () => null,
  );
  return { scenario, now };
}

export function DemoBadge() {
  const t = useT();
  const { scenario } = useDemoState();
  if (!scenario || scenario === "default") return null;
  const labels: Record<string, string> = {
    empty: t.demo.empty,
    error: t.demo.error,
    "error-write": t.demo.errorWrite,
    slow: t.demo.slow,
  };
  return (
    <span
      data-testid="demo-badge"
      className="hidden shrink-0 items-center rounded-full border border-warning px-2 py-0.5 text-xs text-warning sm:inline-flex"
    >
      {t.demo.label}: {labels[scenario] ?? scenario}
    </span>
  );
}

/**
 * Рядок «Версія: <commit> · <branch> · <mode>» (T-140).
 *
 * Показує, який код насправді віддає сервер: у dev-режимі мітка читається з `.git`
 * на кожен запит, тому збігається з `git rev-parse --short HEAD` без перезапуску.
 * Якщо мітку прочитати не вдалося — рядка немає, це не збій інтерфейсу.
 */
function VersionLine() {
  const t = useT();
  const { data } = useQuery({
    queryKey: queryKeys.service,
    queryFn: fetchServiceInfo,
    staleTime: 10_000,
    retry: 0,
  });

  if (!data) return null;

  return (
    <>
      <DropdownMenuLabel className="font-mono text-xs font-normal text-fg-secondary" data-testid="service-version">
        {t.demo.version}: {data.commit} · {data.branch} · {data.mode}
      </DropdownMenuLabel>
      {data.data ? (
      <DropdownMenuLabel
        className="text-xs font-normal text-fg-secondary"
        data-testid="service-data"
      >
        {data.data === "file" ? t.demo.dataFile : t.demo.dataMemory}
        </DropdownMenuLabel>
      ) : null}
    </>
  );
}

/** Розділ «Службове» в меню профілю, лише коли NEXT_PUBLIC_DEV_TOOLS=1. */
export function DemoMenuItems({ onResetRequest }: { onResetRequest: () => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const scenario = React.useSyncExternalStore(
    subscribeCookie,
    () => readCookie(SCENARIO_COOKIE) ?? "default",
    () => "default",
  );

  const pickScenario = (value: DemoScenario) => {
    writeCookie(SCENARIO_COOKIE, value);
    void queryClient.invalidateQueries();
  };

  const pickTime = (value: "morning" | "evening") => {
    const iso = value === "morning" ? "2026-12-07T05:30:00Z" : "2026-12-07T17:30:00Z";
    writeCookie(NOW_COOKIE, iso);
    void queryClient.invalidateQueries();
  };



  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuLabel>{t.demo.section}</DropdownMenuLabel>
      <VersionLine />
      <DropdownMenuItem asChild>
        <Link href="/map">{t.shell.navMap}</Link>
      </DropdownMenuItem>
      <DropdownMenuItem asChild>
        <Link href="/design">{t.design.title}</Link>
      </DropdownMenuItem>
      <DropdownMenuItem asChild>
        <Link href="/design/data">{t.data.title}</Link>
      </DropdownMenuItem>
      <DropdownMenuItem asChild>
        <Link href="/changes">{t.changes.title}</Link>
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuLabel>{t.demo.state}</DropdownMenuLabel>
      {(
        [
          ["default", t.demo.normal],
          ["empty", t.demo.empty],
          ["error", t.demo.error],
          ["error-write", t.demo.errorWrite],
          ["slow", t.demo.slow],
        ] as [DemoScenario, string][]
      ).map(([value, label]) => (
        <DropdownMenuItem key={value} onSelect={() => pickScenario(value)}>
          <span aria-hidden="true" className="w-3 text-xs">
            {scenario === value ? "•" : ""}
          </span>
          {label}
        </DropdownMenuItem>
      ))}
      <DropdownMenuSeparator />
      <DropdownMenuLabel>{t.demo.clock}</DropdownMenuLabel>
      <DropdownMenuItem onSelect={() => pickTime("morning")}>{t.demo.morning}</DropdownMenuItem>
      <DropdownMenuItem onSelect={() => pickTime("evening")}>{t.demo.evening}</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={onResetRequest}>{t.demo.reset}</DropdownMenuItem>
    </>
  );
}

/**
 * Скидання демо-даних із підтвердженням (T-201). Діалог живе поза меню:
 * інакше закриття меню розмонтовує його разом із собою.
 */
export function ResetConfirmDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useT();
  const queryClient = useQueryClient();

  const reset = async () => {
    await resetDemoData();
    clearCookie(SCENARIO_COOKIE);
    clearCookie(NOW_COOKIE);
    onOpenChange(false);
    void queryClient.invalidateQueries();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{t.demo.resetTitle}</DialogTitle>
        <DialogDescription>{t.demo.resetText}</DialogDescription>
        <p className="text-sm text-fg-secondary">{t.demo.resetList}</p>
        <p className="text-sm text-fg-secondary">{t.demo.resetUndo}</p>
        <div className="flex items-center justify-end gap-2">
          <Button autoFocus variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            {t.demo.resetCancel}
          </Button>
          <Button variant="danger" size="sm" onClick={() => void reset()}>
            {t.demo.resetConfirm}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Обгортка тригера, щоб Topbar не знав деталей демо-панелі. */
export function DemoSection({ onResetRequest }: { onResetRequest: () => void }) {
  return <DemoMenuItems onResetRequest={onResetRequest} />;
}

export { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger };
