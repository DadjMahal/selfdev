"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Чип-фільтр на шарі ліда (`ms-chip`): стан задає `aria-pressed`, тому вигляд
 * перемикається без жодного класу в компоненті.
 */
export function Chip({
  className,
  pressed = false,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { pressed?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn("ms-chip", className)}
      {...props}
    />
  );
}

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

/** Перемикач-сегмент (`ms-seg`): кілька рівнозначних подань одного екрана. */
export function Segment<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("ms-seg", className)}>
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          aria-pressed={item.value === value}
          onClick={() => onChange(item.value)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
