import * as React from "react";
import { ShieldCheck, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { useT } from "@/i18n/useT";

export function StatCard({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-lg border border-line bg-surface p-4",
        className,
      )}
    >
      <span className="text-xs uppercase tracking-wide text-fg-muted">{label}</span>
      <span className="font-display text-3xl leading-tight text-fg">{value}</span>
      {hint ? <span className="text-xs text-fg-secondary">{hint}</span> : null}
    </div>
  );
}

export type Visibility = "private" | "shared" | "public";
export type AiAccess = "none" | "summary" | "full";

const visibilityTone: Record<Visibility, "neutral" | "moon" | "violet"> = {
  private: "neutral",
  shared: "moon",
  public: "violet",
};

export function PrivacyBadge({
  visibility,
  aiAccess,
  className,
}: {
  visibility: Visibility;
  aiAccess: AiAccess;
  className?: string;
}) {
  const t = useT();
  return (
    <div
      className={cn("flex flex-wrap items-center gap-2", className)}
      aria-label={`${t.privacy.visibleLabel}: ${t.privacy.visibility[visibility]}. ${t.privacy.aiLabel}: ${t.privacy.aiAccess[aiAccess]}`}
    >
      <Badge tone={visibilityTone[visibility]}>
        <ShieldCheck aria-hidden="true" className="size-3" strokeWidth={1.5} />
        {t.privacy.visibility[visibility]}
      </Badge>
      <Badge tone={aiAccess === "none" ? "neutral" : "accent"}>
        <Sparkles aria-hidden="true" className="size-3" strokeWidth={1.5} />
        {t.privacy.aiAccess[aiAccess]}
      </Badge>
    </div>
  );
}

export function AiBadge({ className, label }: { className?: string; label?: string }) {
  const t = useT();
  return (
    <Badge tone="violet" className={className}>
      <Sparkles aria-hidden="true" className="size-3" strokeWidth={1.5} />
      {label ?? t.ai.badge}
    </Badge>
  );
}
