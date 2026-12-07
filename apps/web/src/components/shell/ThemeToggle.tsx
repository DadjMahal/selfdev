"use client";

import * as React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconButton } from "@/components/ui/IconButton";
import { useT } from "@/i18n/useT";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import {
  isThemeChoice,
  parseStoredTheme,
  resolveTheme,
  THEME_STORAGE_KEY,
  type ThemeChoice,
} from "@/lib/theme";

const themeEvent = "ms-theme-change";

function subscribe(onChange: () => void): () => void {
  window.addEventListener(themeEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(themeEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readChoice(): ThemeChoice {
  return parseStoredTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
}

function applyChoice(choice: ThemeChoice): void {
  const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
  const resolved = resolveTheme(choice, prefersLight);
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.dataset.themeChoice = choice;
  root.style.colorScheme = resolved === "light" ? "light" : "dark";
}

/** Вибір теми: «Тінь», «Світло», «Як у системі». Зберігається в localStorage. */
export function ThemeToggle({ className }: { className?: string }) {
  const t = useT();
  const choice = React.useSyncExternalStore(subscribe, readChoice, () => "system" as ThemeChoice);

  React.useEffect(() => {
    applyChoice(choice);
  }, [choice]);

  React.useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => {
      if (readChoice() === "system") applyChoice("system");
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const select = React.useCallback((next: string) => {
    if (!isThemeChoice(next)) return;
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
    applyChoice(next);
    window.dispatchEvent(new Event(themeEvent));
  }, []);

  const label = `${t.themes.label}: ${t.themes[choice]}`;
  const Icon = choice === "light" ? Sun : choice === "shadow" ? Moon : Monitor;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton label={label} variant="ghost" size="sm" className={cn(className)}>
          <Icon aria-hidden="true" className="size-4" strokeWidth={1.5} />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={choice} onValueChange={select}>
          <DropdownMenuRadioItem value="shadow">{t.themes.shadow}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="light">{t.themes.light}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">{t.themes.system}</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
