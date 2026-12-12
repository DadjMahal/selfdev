import * as React from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
  children,
}: {
  eyebrow?: React.ReactNode;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className={cn("flex flex-col gap-3 border-b border-line pb-5", className)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          {eyebrow ? (
            <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-fg-muted">
              {eyebrow}
            </div>
          ) : null}
          <h1 className="font-display text-3xl leading-tight text-fg">{title}</h1>
          {description ? (
            <p className="measure text-sm text-fg-secondary">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </header>
  );
}

export function SectionHeading({
  id,
  title,
  description,
  actions,
  level = 2,
  className,
}: {
  /** Ідентифікатор заголовка: на нього посилається `aria-labelledby` секції (I-10). */
  id?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  level?: 2 | 3;
  className?: string;
}) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-3", className)}>
      <div className="flex flex-col gap-1">
        <Heading
          id={id}
          className={cn(
            "font-display text-fg",
            level === 2 ? "text-2xl leading-snug" : "text-xl leading-snug",
          )}
        >
          {title}
        </Heading>
        {description ? <p className="text-sm text-fg-secondary">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}
