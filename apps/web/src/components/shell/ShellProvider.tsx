"use client";

import * as React from "react";
import { CommandPalette } from "@/components/shell/CommandPalette";
import { QuickCapture } from "@/components/shell/QuickCapture";
import { AiPanel } from "@/components/shell/AiPanel";

interface ShellUi {
  openPalette: () => void;
  openCapture: () => void;
  openAi: () => void;
}

const ShellUiContext = React.createContext<ShellUi | null>(null);

/**
 * Стан накладок оболонки (палітра, швидке захоплення, AI-панель), гарячі клавіші
 * і повернення фокуса на елемент, який накладку відкрив.
 */
export function ShellProvider({ children }: { children: React.ReactNode }) {
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [captureOpen, setCaptureOpen] = React.useState(false);
  const [aiOpen, setAiOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLElement | null>(null);

  /** Перемикання теми з палітри: та сама логіка, що в меню профілю (T-122). */
  const toggleTheme = React.useCallback(() => {
    const root = document.documentElement;
    const next = root.dataset.theme === "light" ? "shadow" : "light";
    root.dataset.theme = next;
    root.dataset.themeChoice = next;
    root.style.colorScheme = next === "light" ? "light" : "dark";
    window.localStorage.setItem("ms-theme", next);
  }, []);

  const rememberTrigger = React.useCallback(() => {
    triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }, []);

  const restoreTrigger = React.useCallback(() => {
    triggerRef.current?.focus();
    triggerRef.current = null;
  }, []);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        rememberTrigger();
        setPaletteOpen(true);
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "j") {
        event.preventDefault();
        rememberTrigger();
        setAiOpen((current) => !current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [rememberTrigger]);

  const value = React.useMemo<ShellUi>(
    () => ({
      openPalette: () => {
        rememberTrigger();
        setPaletteOpen(true);
      },
      openCapture: () => {
        rememberTrigger();
        setCaptureOpen(true);
      },
      openAi: () => {
        rememberTrigger();
        setAiOpen((current) => !current);
      },
    }),
    [rememberTrigger],
  );

  return (
    <ShellUiContext.Provider value={value}>
      {children}
      <CommandPalette
        open={paletteOpen}
        onOpenChange={(next) => {
          setPaletteOpen(next);
          if (!next) restoreTrigger();
        }}
        onCapture={() => setCaptureOpen(true)}
        onToggleTheme={toggleTheme}
      />
      <QuickCapture
        open={captureOpen}
        onOpenChange={(next) => {
          setCaptureOpen(next);
          if (!next) restoreTrigger();
        }}
      />
      <AiPanel
        open={aiOpen}
        onOpenChange={(next) => {
          setAiOpen(next);
          if (!next) restoreTrigger();
        }}
      />
    </ShellUiContext.Provider>
  );
}

export function useShellUi(): ShellUi {
  const context = React.useContext(ShellUiContext);
  if (!context) throw new Error("useShellUi must be used within ShellProvider");
  return context;
}
