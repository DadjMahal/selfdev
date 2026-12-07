"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs leading-tight",
  {
    variants: {
      tone: {
        neutral: "border-line bg-surface text-fg-secondary",
        accent: "border-accent bg-surface text-accent",
        violet: "border-violet bg-surface text-violet",
        moon: "border-moon bg-surface text-moon",
        success: "border-success bg-surface text-success",
        warning: "border-warning bg-surface text-warning",
        danger: "border-danger bg-surface text-danger",
        info: "border-info bg-surface text-info",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>;

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
