"use client";

import { Sparkles } from "lucide-react";
import { useT } from "@/i18n/useT";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/Sheet";
import { AiBadge } from "@/components/patterns/StatCard";

export function AiPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (value: boolean) => void }) {
  const t = useT();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" aria-describedby="ai-panel-description">
        <div className="flex items-center gap-2">
          <AiBadge />
          <SheetTitle>{t.ai.title}</SheetTitle>
        </div>
        <SheetDescription id="ai-panel-description">{t.ai.subtitle}</SheetDescription>

        <div className="flex flex-col gap-3 rounded-md border border-line bg-surface p-4">
          <div className="flex items-start gap-2 text-sm text-fg-secondary">
            <Sparkles aria-hidden="true" className="mt-1 size-4 shrink-0 text-violet" strokeWidth={1.5} />
            <p>{t.ai.stubMessage}</p>
          </div>
          <p className="text-xs uppercase tracking-wide text-fg-muted">{t.ai.comingSoon}</p>
        </div>

        <div className="mt-auto flex flex-col gap-2">
          <label htmlFor="ai-input" className="text-xs uppercase tracking-wide text-fg-muted">
            {t.ai.inputPlaceholder}
          </label>
          <Input id="ai-input" disabled placeholder={t.ai.inputPlaceholder} />
          <Button disabled size="sm">
            {t.ai.send}
          </Button>
          <p className="text-xs text-fg-muted">{t.ai.disabledNote}</p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
