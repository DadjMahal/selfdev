"use client";

import { useEffect } from "react";
import { setPageTitle } from "@/lib/page-title";

/**
 * Повідомляє крихти про назву сторінки. Один спільний механізм для всіх сторінок:
 * сторінка сама вирішує, як її назвати (з реєстру, словника або даних).
 */
export function SetPageTitle({ title }: { title: string | null }) {
  useEffect(() => {
    setPageTitle(title);
    return () => setPageTitle(null);
  }, [title]);

  return null;
}
