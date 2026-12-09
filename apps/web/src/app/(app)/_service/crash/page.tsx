"use client";

import { getDictionary } from "@/i18n";

/**
 * Службова сторінка для перевірки межі помилок (T-135).
 * Кидає на клієнті, щоб `app/(app)/error.tsx` перехопив помилку в браузері.
 * Існує лише при увімкнених засобах розробки — інакше показує 404-текст.
 */
export default function ServiceCrashPage(): React.ReactElement {
  if (process.env.NEXT_PUBLIC_DEV_TOOLS !== "1") {
    const t = getDictionary().errorBoundary;
    return <p className="text-sm text-fg-muted">{t.title}</p>;
  }
  throw new Error(getDictionary().errorBoundary.title);
}
