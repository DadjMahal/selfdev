"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** Тони бейджа беруть вигляд із шару ліда (`ms-badge--*`), без рамок і заливок поза токенами. */
const badgeVariants = cva("ms-badge", {
  variants: {
    tone: {
      neutral: "",
      accent: "ms-badge--accent",
      violet: "ms-badge--ai",
      moon: "ms-badge--moon",
      success: "ms-badge--ok",
      warning: "ms-badge--warn",
      danger: "bg-danger/12 text-danger",
      info: "ms-badge--accent",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>;

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
