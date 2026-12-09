"use client";

import * as React from "react";

import { getDictionary } from "@/i18n";

/**
 * Службова сторінка для перевірки межі помилок (T-135).
 * Кидає з ефекту після гідратації: помилку перехоплює межа в браузері,
 * серверний рендер лишається чистим. Існує лише із засобами розробки.
 */
export default function ServiceCrashPage(): React.ReactElement {
  const t = getDictionary().errorBoundary;
  const devTools = process.env.NEXT_PUBLIC_DEV_TOOLS === "1";

  React.useEffect(() => {
    if (devTools) throw new Error(t.title);
  }, [devTools, t.title]);

  return <p className="text-sm text-fg-muted">{t.text}</p>;
}
