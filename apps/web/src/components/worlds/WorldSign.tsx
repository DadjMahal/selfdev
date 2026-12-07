import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Шість знаків світів: лінійні SVG 24×24, товщина лінії 1.5, currentColor, без заливки.
 * Знак світу — навігаційний орієнтир, а не ілюстрація (docs/02-design.md).
 */
export type WorldId = "self" | "knowledge" | "creation" | "people" | "outer" | "system";

const paths: Record<WorldId, React.ReactNode> = {
  self: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="1.5" />
    </>
  ),
  knowledge: (
    <>
      <path d="M12 3 21 12 12 21 3 12Z" />
      <path d="M12 8 16 12 12 16 8 12Z" />
    </>
  ),
  creation: (
    <path d="M12 12c0.8 0 1.5-0.8 1.2-1.6-0.4-1.1-1.9-1.4-3-0.8-1.4 0.8-1.6 3-0.3 4.1 1.6 1.3 4.3 0.6 5.2-1.3 1-2.2-0.4-5-3.1-5.4" />
  ),
  people: (
    <>
      <circle cx="9.5" cy="12" r="4.5" />
      <circle cx="14.5" cy="12" r="4.5" />
    </>
  ),
  outer: (
    <>
      <circle cx="12" cy="12" r="5" />
      <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18" />
    </>
  ),
  system: <path d="M12 3 19.8 7.5v9L12 21 4.2 16.5v-9Z" />,
};

export function WorldSign({
  world,
  className,
  size = 24,
  title,
}: {
  world: WorldId;
  className?: string;
  size?: number;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : "presentation"}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={cn("shrink-0", className)}
    >
      {paths[world]}
    </svg>
  );
}

const knownWorlds: readonly WorldId[] = [
  "self",
  "knowledge",
  "creation",
  "people",
  "outer",
  "system",
];

export function isWorldId(value: string): value is WorldId {
  return (knownWorlds as readonly string[]).includes(value);
}
