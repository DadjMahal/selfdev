"use client";

import * as React from "react";
import Link from "next/link";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { ErrorState } from "@/components/patterns/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useShellUi } from "@/components/shell/ShellProvider";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import {
  useInbox,
  useIntegrations,
  useResolve,
  useUndo,
  type InboxAction,
  type InboxItem,
  type InboxStatus,
} from "@/lib/inbox/api";
import { suggestCapture } from "@/features/inbox/lib/suggest";
import { formatDayMonth } from "@/lib/dates";
import { useTodayDate } from "@/lib/use-today";
import { useT } from "@/i18n/useT";

/** Час із ISO-позначки: «18:42». */
function clockOf(iso: string): string {
  return iso.slice(11, 16);
}

/** Час із ISO-позначки для підпису джерела: «сьогодні, 18:42». */
function sourceTime(createdAt: string, today: string, t: ReturnType<typeof useT>): string {
  const date = createdAt.slice(0, 10);
  const time = clockOf(createdAt);
  if (date === today) return `${t.common.today}, ${time}`;
  return `${formatDayMonth(date)}, ${time}`;
}

export function InboxScreen() {
  const t = useT();
  const today = useTodayDate();
  const { toast } = useToast();
  const { openCapture } = useShellUi();
  const [status, setStatus] = React.useState<InboxStatus>("open");

  const query = useInbox({ status });
  const integrations = useIntegrations();
  const resolve = useResolve();
  const undo = useUndo();

  const openCount = useInbox({ status: "open" }).data?.meta.total ?? 0;
  const items = query.data?.data ?? [];

  const act = async (item: InboxItem, action: InboxAction) => {
    try {
      await resolve.mutateAsync({ id: item.id, input: { action } });
      const saved =
        action === "task"
          ? t.inbox.savedTask
          : action === "journal"
            ? t.inbox.savedJournal
            : action === "idea"
              ? t.inbox.savedIdea
              : t.inbox.archived;
      toast({
        title: saved,
        description: item.text,
        tone: "success",
        action: { label: t.inbox.actions.undo, onClick: () => void undoNow(item) },
      });
    } catch {
      toast({ title: t.inbox.errorTitle, tone: "danger" });
    }
  };

  const undoNow = async (item: InboxItem) => {
    try {
      await undo.mutateAsync(item.id);
      toast({ title: t.inbox.undone, description: item.text, tone: "success" });
    } catch {
      toast({ title: t.inbox.errorTitle, tone: "danger" });
    }
  };

  /** Підказка для нерозібраного: спершу з API, далі — власна евристика (T-324). */
  const suggestionOf = (item: InboxItem) => {
    if (item.suggested) return item.suggested;
    const local = suggestCapture(item.text, today);
    return { action: local.kind ?? "journal", due_date: local.dueDate ?? undefined, due_time: local.dueTime ?? undefined };
  };

  const primaryLabel = (item: InboxItem): string => {
    const suggestion = suggestionOf(item);
    const action = suggestion.action === "archive" ? "journal" : suggestion.action;
    const label = t.inbox.actions[action as "task" | "journal" | "idea"];
    const due = "due_date" in suggestion ? suggestion.due_date : null;
    const time = "due_time" in suggestion ? suggestion.due_time : null;
    if (action === "task" && due) {
      return `${label} · ${due === today ? t.tasks.dueToday : formatDayMonth(due)}${time ? `, ${time}` : ""}`;
    }
    return label;
  };

  return (
    <div className="ms-stack">
      <SetPageTitle title={t.inbox.title} />
      <header className="ms-hero">
        <p className="ms-eyebrow">{t.inbox.title}</p>
        <div className="ms-hero-row">
          <h1 className="ms-title">{t.inbox.subtitle}</h1>
          <div className="ms-inline">
            <Button size="md" onClick={openCapture}>
              {t.inbox.capture}
            </Button>
          </div>
        </div>
        <p className="ms-lead">{t.inbox.description}</p>
      </header>

      <div className="ms-inline" role="group" aria-label={t.inbox.title}>
        <Chip pressed={status === "open"} onClick={() => setStatus("open")}>
          {`${t.inbox.chips.open} · ${openCount}`}
        </Chip>
        <Chip pressed={status === "done"} onClick={() => setStatus("done")}>
          {t.inbox.chips.done}
        </Chip>
        <Chip pressed={status === "all"} onClick={() => setStatus("all")}>
          {t.inbox.chips.all}
        </Chip>
      </div>

      <div className="ms-grid ms-split">
        <div className="ms-stack">
          {query.isLoading ? (
            <div className="ms-stack ms-stack--tight">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : query.isError ? (
            <ErrorState
              title={t.inbox.error}
              description={t.inbox.emptyHint}
              onRetry={() => void query.refetch()}
            />
          ) : items.length === 0 ? (
            <Card className="ms-empty">
              <span className="ms-empty-mark" aria-hidden="true" />
              <p className="ms-h2">{t.inbox.empty}</p>
              <p className="ms-small">{t.inbox.emptyHint}</p>
              <Button variant="secondary" size="md" onClick={openCapture}>
                {t.inbox.capture}
              </Button>
            </Card>
          ) : (
            items.map((item) => {
              const decided = item.question !== null;
              const resolved = item.status === "done" || item.status === "archived";
              return (
                <Card
                  key={item.id}
                  variant={decided ? "ai" : "default"}
                  className={`ms-item${decided ? " is-open" : ""}`}
                  data-inbox-item={item.id}
                  data-testid={`inbox-item-${item.id}`}
                >
                  <p className="ms-source">
                    <span className="ms-dot" aria-hidden="true" />
                    {t.inbox.source[item.source]} · {sourceTime(item.created_at, today, t)}
                    {item.input === "voice" && item.duration_s
                      ? ` · ${t.inbox.voice} · ${item.duration_s} ${t.inbox.seconds}`
                      : ""}
                  </p>
                  <p className="ms-said">{item.text}</p>

                  {decided && !resolved ? <p className="ms-why">{item.question}</p> : null}
                  {item.status === "failed" ? (
                    <p className="ms-small">
                      <Badge tone="warning">{t.inbox.status.failed}</Badge> {item.error ?? ""}
                    </p>
                  ) : null}

                  {resolved ? (
                    <div className="ms-result">
                      <Badge tone="success">
                        {item.kind ? t.inbox.kinds[item.kind] : t.inbox.status.archived}
                      </Badge>
                      <span className="ms-row-body">
                        <span className="ms-row-title">{item.result?.label ?? item.text}</span>
                        <span className="ms-row-meta">
                          {item.due_date ? `${formatDayMonth(item.due_date)}${item.due_time ? `, ${item.due_time}` : ""}` : t.inbox.status.done}
                        </span>
                      </span>
                      <span className="ms-inline">
                        {item.result?.route ? (
                          <Button size="sm" variant="ghost" asChild>
                            <Link href={item.result.route}>{t.inbox.actions.open}</Link>
                          </Button>
                        ) : null}
                        {item.status === "done" ? (
                          <Button size="sm" variant="ghost" onClick={() => void undoNow(item)}>
                            {t.inbox.actions.undo}
                          </Button>
                        ) : null}
                      </span>
                    </div>
                  ) : (
                    <div className="ms-inline">
                      <Button size="sm" onClick={() => void act(item, suggestionOf(item).action as InboxAction)}>
                        {primaryLabel(item)}
                      </Button>
                      {(suggestionOf(item).action as string) !== "journal" ? (
                        <Button size="sm" variant="ghost" onClick={() => void act(item, "journal")}>
                          {t.inbox.actions.journal}
                        </Button>
                      ) : null}
                      {(suggestionOf(item).action as string) !== "idea" ? (
                        <Button size="sm" variant="ghost" onClick={() => void act(item, "idea")}>
                          {t.inbox.actions.idea}
                        </Button>
                      ) : null}
                      <Button size="sm" variant="ghost" onClick={() => void act(item, "archive")}>
                        {t.inbox.actions.archive}
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>

        <div className="ms-stack">
          <Card>
            <h2 className="ms-h2">{t.inbox.howTitle}</h2>
            <ol className="ms-list">
              {t.inbox.howSteps.map((step, index) => (
                <li key={step} className="ms-row">
                  <span className="ms-phase-dot is-now">{index + 1}</span>
                  <span className="ms-row-body">
                    <span className="ms-row-title">{step}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Card>

          <Card>
            <h2 className="ms-h2">{t.inbox.connectionsTitle}</h2>
            {integrations.data?.map((item) => (
              <div key={item.id} className="ms-kv">
                <span className="ms-row-body">
                  <span className="ms-row-title">{t.inbox.connections[item.id]}</span>
                  <span className="ms-row-meta">{item.last_ok_at ? item.last_ok_at.slice(0, 10) : ""}</span>
                </span>
                <span className="ms-inline">
                  <span className="ms-dot" aria-hidden="true" />
                  <Badge tone={item.configured ? "success" : "neutral"}>
                    {item.configured ? t.inbox.configured : t.inbox.notConfigured}
                  </Badge>
                </span>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}
