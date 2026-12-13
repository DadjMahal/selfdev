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
    <header className={cn("ms-hero", className)}>
      {eyebrow ? <p className="ms-eyebrow">{eyebrow}</p> : null}
      <div className="ms-hero-row">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="ms-title">{title}</h1>
          {description ? <p className="ms-lead">{description}</p> : null}
        </div>
        {actions ? <div className="ms-inline">{actions}</div> : null}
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
        <Heading id={id} className={level === 2 ? "ms-h2" : "ms-h2 text-lg"}>
          {title}
        </Heading>
        {description ? <p className="ms-small">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}
