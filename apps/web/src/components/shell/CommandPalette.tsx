"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/useT";
import { useRegistry } from "@/lib/registry-context";
import { WorldSign, isWorldId } from "@/components/worlds/WorldSign";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { useRouter } from "next/navigation";

type Item =
  | { kind: "module"; id: string; label: string; hint: string; route: string; world: string }
  | { kind: "action"; id: string; label: string; hint: string };

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (value: boolean) => void }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const registry = useRegistry();
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);

  const moduleItems = React.useMemo<Item[]>(
    () =>
      registry.modules.map((module) => ({
        kind: "module",
        id: module.id,
        label: module.title_uk,
        hint: registry.worldById(module.world)?.title_uk ?? "",
        route: module.route,
        world: module.world,
      })),
    [registry],
  );

  const actionItems = React.useMemo<Item[]>(
    () => [
      { kind: "action", id: "note", label: t.palette.note, hint: t.palette.groupCreate },
      { kind: "action", id: "task", label: t.palette.task, hint: t.palette.groupCreate },
      { kind: "action", id: "idea", label: t.palette.idea, hint: t.palette.groupCreate },
    ],
    [t],
  );

  const normalized = query.trim().toLowerCase();
  const matches = React.useMemo(() => {
    const pool = [...moduleItems, ...actionItems];
    if (!normalized) return pool;
    return pool.filter((item) => `${item.label} ${item.hint}`.toLowerCase().includes(normalized));
  }, [actionItems, moduleItems, normalized]);

  const handleOpenChange = (value: boolean) => {
    if (!value) {
      setQuery("");
      setActive(0);
    }
    onOpenChange(value);
  };

  const run = (item: Item) => {
    handleOpenChange(false);
    if (item.kind === "module") {
      router.push(item.route);
      return;
    }
    toast({ title: t.palette.savedDemo, description: item.label, tone: "success" });
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % Math.max(matches.length, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index - 1 + matches.length) % Math.max(matches.length, 1));
    } else if (event.key === "Enter") {
      const item = matches[active];
      if (item) {
        event.preventDefault();
        run(item);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent showClose={false} className="top-24 translate-y-0 p-0" aria-describedby={undefined}>
        <DialogTitle className="sr-only">{t.palette.title}</DialogTitle>
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <Search aria-hidden="true" className="size-4 text-fg-muted" strokeWidth={1.5} />
          <Input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder={t.palette.placeholder}
            aria-label={t.palette.placeholder}
            aria-controls="command-list"
            aria-activedescendant={matches[active] ? `command-${matches[active].id}` : undefined}
            className="h-10 border-0 bg-transparent px-0"
          />
        </div>
        <div id="command-list" role="listbox" aria-label={t.palette.title} className="max-h-80 overflow-y-auto p-2">
          {matches.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-fg-secondary">{t.palette.empty}</p>
          ) : (
            matches.map((item, index) => {
              const isActive = index === active;
              const current = item.kind === "module" && item.route === pathname;
              return (
                <button
                  key={`${item.kind}-${item.id}`}
                  id={`command-${item.id}`}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  aria-current={current ? "page" : undefined}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => run(item)}
                  className={cn(
                    "flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left text-sm",
                    isActive ? "bg-surface text-fg" : "text-fg-secondary",
                  )}
                >
                  {item.kind === "module" && isWorldId(item.world) ? (
                    <WorldSign world={item.world} size={16} />
                  ) : (
                    <span aria-hidden="true" className="size-4" />
                  )}
                  <span className="flex-1 truncate">{item.label}</span>
                  <span className="text-xs text-fg-muted">{item.hint}</span>
                </button>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
