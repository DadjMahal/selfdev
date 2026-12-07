"use client";

import * as React from "react";
import { useT } from "@/i18n/useT";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/Dialog";
import { Textarea } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";

export function QuickCapture({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
}) {
  const t = useT();
  const { toast } = useToast();
  const [text, setText] = React.useState("");

  const handleOpenChange = (value: boolean) => {
    if (!value) setText("");
    onOpenChange(value);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent aria-describedby="capture-description">
        <DialogTitle>{t.capture.title}</DialogTitle>
        <DialogDescription id="capture-description">{t.capture.description}</DialogDescription>
        <div className="mt-4 flex flex-col gap-3">
          <Textarea
            autoFocus
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={t.capture.placeholder}
            aria-label={t.capture.placeholder}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => handleOpenChange(false)}>
              {t.common.cancel}
            </Button>
            <Button
              size="sm"
              onClick={() => {
                toast({ title: t.capture.saved, description: text.slice(0, 80), tone: "success" });
                handleOpenChange(false);
              }}
            >
              {t.capture.save}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
