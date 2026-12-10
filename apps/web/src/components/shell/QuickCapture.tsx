"use client";

import * as React from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/Dialog";
import { Textarea } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/api/client";
import { toRoute } from "@/lib/routes";
import { useT } from "@/i18n/useT";

type CaptureKind = "note" | "task" | "idea";

const DRAFT_KEY = "ms-capture-draft";

/**
 * Швидке захоплення (T-112): нотатка, завдання або ідея однією дією.
 * Текст переживає закриття вікна, при помилці лишається в полі й має «Повторити».
 */
export function QuickCapture({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
}) {
  const t = useT();
  const { toast } = useToast();
  const client = useQueryClient();
  const [text, setText] = React.useState(() =>
    typeof window === "undefined" ? "" : (window.localStorage.getItem(DRAFT_KEY) ?? ""),
  );
  const [kind, setKind] = React.useState<CaptureKind>("note");
  const [saving, setSaving] = React.useState(false);
  const [route, setRoute] = React.useState<string | null>(null);

  const remember = (value: string) => {
    setText(value);
    if (typeof window !== "undefined") window.localStorage.setItem(DRAFT_KEY, value);
  };

  const handleOpenChange = (value: boolean) => {
    if (!value && text.trim().length === 0) setRoute(null);
    onOpenChange(value);
  };

  const save = async () => {
    if (text.trim().length === 0) return;
    setSaving(true);
    try {
      const response = await api<{ data: { ref?: { route?: string } | null } }>("capture", "/capture", {
        method: "POST",
        json: { body: text, kind },
      });
      window.localStorage.removeItem(DRAFT_KEY);
      setRoute(response.data.ref?.route ?? null);
      toast({ title: t.capture.saved, description: text.slice(0, 80), tone: "success" });
      void client.invalidateQueries({ queryKey: ["today"] });
      void client.invalidateQueries({ queryKey: ["journal"] });
      void client.invalidateQueries({ queryKey: ["tasks"] });
      setText("");
    } catch {
      toast({ title: t.capture.failed, tone: "danger" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent aria-describedby="capture-description">
        <DialogTitle>{t.capture.title}</DialogTitle>
        <DialogDescription id="capture-description">{t.capture.description}</DialogDescription>
        <div className="mt-4 flex flex-col gap-3">
          <div className="flex gap-2" role="group" aria-label={t.capture.title}>
            {(["note", "task", "idea"] as CaptureKind[]).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={kind === value}
                onClick={() => setKind(value)}
                className={
                  kind === value
                    ? "rounded-md bg-accent px-3 py-2 text-sm text-on-accent"
                    : "rounded-md border border-line-strong px-3 py-2 text-sm text-fg"
                }
              >
                {t.capture.kinds[value]}
              </button>
            ))}
          </div>
          <Textarea
            autoFocus
            value={text}
            onChange={(event) => remember(event.target.value)}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") void save();
            }}
            placeholder={t.capture.placeholder}
            aria-label={t.capture.placeholder}
          />
          {route ? (
            <Link href={toRoute(route)} className="text-sm text-accent">
              {t.capture.openSaved}
            </Link>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => handleOpenChange(false)}>
              {t.common.cancel}
            </Button>
            <Button size="sm" onClick={() => void save()} disabled={saving}>
              {saving ? t.common.saving : text.length > 0 ? t.capture.save : t.capture.retry}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
