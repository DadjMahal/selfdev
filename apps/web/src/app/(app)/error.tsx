"use client";

import Link from "next/link";

import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n/useT";

/**
 * Межа помилок групи (app) — T-135.
 * Людина бачить спокійний текст зі словника, а не типову сторінку Next англійською.
 * Технічний текст показуємо лише при увімкнених засобах розробки.
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useT();

  return (
    <div
      data-error-boundary=""
      className="mx-auto flex w-full max-w-xl flex-col gap-4 rounded-lg border border-line bg-surface p-6"
    >
      <h1 className="text-xl font-semibold text-fg">{t.errorBoundary.title}</h1>
      <p className="text-sm text-muted">{t.errorBoundary.text}</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={reset}>{t.errorBoundary.retry}</Button>
        <Button asChild variant="secondary">
          <Link href="/today">{t.errorBoundary.toToday}</Link>
        </Button>
      </div>
      {process.env.NEXT_PUBLIC_DEV_TOOLS === "1" ? (
        <details className="text-xs text-muted">
          <summary className="cursor-pointer">{t.errorBoundary.details}</summary>
          <pre className="mt-2 whitespace-pre-wrap break-all">{error.message}</pre>
        </details>
      ) : null}
    </div>
  );
}
