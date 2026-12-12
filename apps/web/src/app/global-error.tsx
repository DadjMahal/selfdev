"use client";

import Link from "next/link";

import { getDictionary } from "@/i18n";

import "@/app/globals.css";

/**
 * Коренева межа помилок — T-135. Замінює власний html/body, тому стилі
 * підключаються тут напряму; тексти — зі словника, без залежності від провайдерів.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = getDictionary().errorBoundary;

  return (
    <html lang="uk">
      <body>
        <main
          data-error-boundary=""
          className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center gap-4 p-6"
        >
          <h1 className="text-xl font-semibold text-fg">{t.title}</h1>
          <p className="text-sm text-muted">{t.text}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={reset}
              className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent"
            >
              {t.retry}
            </button>
            <Link
              href="/today"
              className="rounded-md border border-line-strong px-4 py-2 text-sm font-medium text-fg"
            >
              {t.toToday}
            </Link>
          </div>
          {process.env.NEXT_PUBLIC_DEV_TOOLS === "1" ? (
            <pre className="text-xs whitespace-pre-wrap break-all text-muted">{error.message}</pre>
          ) : null}
        </main>
      </body>
    </html>
  );
}
