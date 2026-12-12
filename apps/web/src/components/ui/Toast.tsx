"use client";

import * as React from "react";
import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/useT";

export type ToastTone = "info" | "success" | "warning" | "danger";

export interface ToastMessage {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
  /* Необовязкова дія в сповіщенні, наприклад «Скасувати» після видалення. */
  action?: { label: string; onClick: () => void };
}

interface ToastContextValue {
  toast: (message: Omit<ToastMessage, "id" | "tone"> & { tone?: ToastTone }) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

const icons: Record<ToastTone, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  danger: TriangleAlert,
};

const tones: Record<ToastTone, string> = {
  info: "border-info text-info",
  success: "border-success text-success",
  warning: "border-warning text-warning",
  danger: "border-danger text-danger",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const t = useT();
  const [messages, setMessages] = React.useState<ToastMessage[]>([]);
  const counter = React.useRef(0);

  const toast = React.useCallback<ToastContextValue["toast"]>((message) => {
    counter.current += 1;
    const id = counter.current;
    setMessages((current) => [...current, { id, tone: "info", ...message }]);
    window.setTimeout(() => {
      setMessages((current) => current.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismiss = React.useCallback((id: number) => {
    setMessages((current) => current.filter((item) => item.id !== id));
  }, []);

  const value = React.useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="region"
        aria-live="polite"
        aria-label={t.common.appName}
        className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(90vw,22rem)] flex-col gap-2"
      >
        {messages.map((message) => {
          const Icon = icons[message.tone];
          return (
            <div
              key={message.id}
              className={cn(
                "pointer-events-auto flex animate-slide-in items-start gap-3 rounded-md border bg-elevated p-3 shadow-md",
                tones[message.tone],
              )}
            >
              <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
              <div className="flex-1">
                <p className="text-sm font-medium text-fg">{message.title}</p>
                {message.description ? (
                  <p className="mt-1 text-xs text-fg-secondary">{message.description}</p>
                ) : null}
                {message.action ? (
                  <button
                    type="button"
                    onClick={() => {
                      message.action?.onClick();
                      dismiss(message.id);
                    }}
                    className="mt-2 text-xs font-medium underline underline-offset-2 hover:text-fg"
                  >
                    {message.action.label}
                  </button>
                ) : null}
              </div>
              <button
                type="button"
                aria-label={t.common.close}
                onClick={() => dismiss(message.id)}
                className="inline-flex size-8 items-center justify-center rounded-sm text-fg-muted hover:bg-surface"
              >
                <X aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = React.useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within ToastProvider");
  return context;
}
