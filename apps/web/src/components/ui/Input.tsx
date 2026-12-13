"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }
>(function Input({ className, invalid, ...props }, ref) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        "ms-input disabled:cursor-not-allowed disabled:opacity-60",
        "focus-visible:border-accent",
        invalid && "border-danger",
        className,
      )}
      {...props}
    />
  );
});

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(function Textarea({ className, invalid, rows = 4, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cn(
        "w-full rounded-md border border-line-control bg-base px-3 py-2 text-base text-fg placeholder:text-fg-muted",
        "focus-visible:border-accent disabled:cursor-not-allowed disabled:opacity-60",
        invalid && "border-danger",
        className,
      )}
      {...props}
    />
  );
});
