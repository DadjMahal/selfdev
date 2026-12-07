import * as React from "react";
import { CircleAlert, Sparkles, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useT } from "@/i18n/useT";

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
  className,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("flex flex-col items-start gap-3 border-dashed", className)}>
      <span aria-hidden="true" className="text-accent">
        {icon ?? <Sparkles className="size-5" strokeWidth={1.5} />}
      </span>
      <div className="flex flex-col gap-1">
        <p className="font-display text-xl text-fg">{title}</p>
        <p className="measure text-sm text-fg-secondary">{description}</p>
      </div>
      {actionLabel && onAction ? (
        <Button variant="secondary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </Card>
  );
}

export function ErrorState({
  title,
  description,
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}) {
  const t = useT();
  return (
    <Card className={cn("flex flex-col items-start gap-3 border-danger", className)}>
      <TriangleAlert aria-hidden="true" className="size-5 text-danger" strokeWidth={1.5} />
      <div className="flex flex-col gap-1">
        <p className="font-display text-xl text-fg">{title ?? t.errors.title}</p>
        <p className="measure text-sm text-fg-secondary">{description ?? t.errors.description}</p>
      </div>
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {t.common.retry}
        </Button>
      ) : null}
    </Card>
  );
}

export function InfoState({
  title,
  description,
  className,
}: {
  title: string;
  description: string;
  className?: string;
}) {
  return (
    <Card className={cn("flex items-start gap-3", className)}>
      <CircleAlert aria-hidden="true" className="mt-1 size-4 shrink-0 text-info" strokeWidth={1.5} />
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-fg">{title}</p>
        <p className="measure text-sm text-fg-secondary">{description}</p>
      </div>
    </Card>
  );
}
