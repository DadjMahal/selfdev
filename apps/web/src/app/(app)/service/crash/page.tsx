import { notFound } from "next/navigation";

import { CrashProbe } from "./CrashProbe";

/**
 * Службова сторінка перевірки межі помилок (T-135).
 * Поза режимом розробки її немає — віддаємо 404.
 */
export default function ServiceCrashPage() {
  if (process.env.NEXT_PUBLIC_DEV_TOOLS !== "1") notFound();
  return <CrashProbe />;
}
