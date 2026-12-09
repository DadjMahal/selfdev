"use client";

import { SubNav } from "@/components/patterns/F1";
import { useT } from "@/i18n/useT";

/** Підменю модуля «Розвиток»: цілі, звички, завдання, огляд (T-116…T-120). */
export function GrowthNav({ current }: { current: string }) {
  const t = useT();
  return (
    <SubNav
      label={t.growth.title}
      current={current}
      items={[
        { href: "/growth", label: t.growth.goals },
        { href: "/growth/habits", label: t.growth.habits },
        { href: "/growth/tasks", label: t.growth.tasks },
        { href: "/growth/review", label: t.growth.review },
      ]}
    />
  );
}
