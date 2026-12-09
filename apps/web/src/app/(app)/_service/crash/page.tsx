import { notFound } from "next/navigation";

import { getDictionary } from "@/i18n";

/**
 * Службова сторінка для перевірки межі помилок (T-135).
 * Існує лише при увімкнених засобах розробки, інакше віддає 404.
 */
export default function ServiceCrashPage(): never {
  if (process.env.NEXT_PUBLIC_DEV_TOOLS !== "1") notFound();
  throw new Error(getDictionary().errorBoundary.title);
}
