"use client";

import * as React from "react";

import { getDictionary } from "@/i18n";

/** Кидає з ефекту після гідратації, щоб помилку перехопила межа в браузері. */
export function CrashProbe(): React.ReactElement {
  const t = getDictionary().errorBoundary;

  React.useEffect(() => {
    throw new Error(t.title);
  }, [t.title]);

  return <p className="text-sm text-fg-muted">{t.text}</p>;
}
