"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Bold, Eye, Italic, List, Pencil, Quote, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconButton } from "@/components/ui/IconButton";
import { Input, Textarea } from "@/components/ui/Input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import { FormField, MoodScale, PrivacyPanel } from "@/components/patterns/F1";
import { SetPageTitle } from "@/components/shell/SetPageTitle";
import {
  useCreateEntry,
  useJournalEntry,
  useDeleteEntry,
  useUpdateEntry,
  type JournalEntry,
  type JournalKind,
} from "@/features/journal/api";
import { initialSaveState, saveReducer, shouldPersist } from "@/features/journal/lib/autosave";
import { parseMarkdown } from "@/lib/markdown";
import { useT } from "@/i18n/useT";

const DRAFT_KEY = "ms-journal-draft";

/** Локальна чернетка переживає перезавантаження (T-114). */
function readDraft(id: string): { title: string; body: string } | null {
  try {
    const raw = window.localStorage.getItem(`${DRAFT_KEY}:${id}`);
    return raw ? (JSON.parse(raw) as { title: string; body: string }) : null;
  } catch {
    return null;
  }
}

/**
 * Редактор запису (T-114). Стан форми народжується з початкових значень пропсами —
 * без ефектів, які переписують стан після завантаження.
 */
export function EntryForm({ entry }: { entry: JournalEntry | null }) {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();
  const create = useCreateEntry();
  const update = useUpdateEntry();
  const remove = useDeleteEntry();

  const [id, setId] = React.useState(entry?.id ?? null);
  const draft = React.useState(() => readDraft(entry?.id ?? "new"))[0];
  const [title, setTitle] = React.useState(entry?.title ?? draft?.title ?? "");
  const [body, setBody] = React.useState(entry?.body_md ?? draft?.body ?? "");
  const [kind, setKind] = React.useState<JournalKind>(entry?.kind ?? "note");
  const [date, setDate] = React.useState(entry?.entry_date ?? "");
  const [mood, setMood] = React.useState<number | null>(entry?.mood ?? null);
  const [tags, setTags] = React.useState((entry?.tags ?? []).join(", "));
  const [visibility, setVisibility] = React.useState<JournalEntry["visibility"]>(
    entry?.visibility ?? "private",
  );
  const [aiAccess, setAiAccess] = React.useState<JournalEntry["ai_access"]>(entry?.ai_access ?? "none");
  const [save, setSave] = React.useState(initialSaveState);
  const [preview, setPreview] = React.useState(false);
  const bodyRef = React.useRef<HTMLTextAreaElement | null>(null);
  const prompt = params.get("prompt");

  const persist = React.useCallback(
    async (draft: { title: string; body: string }) => {
      if (!shouldPersist(id, draft.body)) return;
      setSave((previous) => saveReducer(previous, { type: "save-start" }));
      try {
        const payload = {
          title: draft.title || null,
          body_md: draft.body,
          kind,
          entry_date: date || new Date().toISOString().slice(0, 10),
          mood,
          tags: tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
          visibility,
          ai_access: aiAccess,
        };
        if (id) await update.mutateAsync({ id, patch: payload });
        else {
          const created = await create.mutateAsync(payload);
          setId(created.id);
        }
        window.localStorage.removeItem(`${DRAFT_KEY}:${id ?? "new"}`);
        const at = new Date().toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" });
        setSave((previous) => saveReducer(previous, { type: "save-ok", at }));
      } catch {
        setSave((previous) => saveReducer(previous, { type: "save-fail" }));
        window.localStorage.setItem(`${DRAFT_KEY}:${id ?? "new"}`, JSON.stringify(draft));
      }
    },
    [aiAccess, create, date, id, kind, mood, tags, update, visibility],
  );

  React.useEffect(() => {
    if (save.status === "idle" && !save.dirty) return;
    if (!save.dirty) return;
    const handle = window.setTimeout(() => void persist({ title, body }), 1500);
    return () => window.clearTimeout(handle);
  }, [body, persist, save.dirty, save.status, title]);

  React.useEffect(() => {
    if (!save.dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [save.dirty]);

  const change = (next: { title?: string; body?: string }) => {
    if (next.title !== undefined) setTitle(next.title);
    if (next.body !== undefined) setBody(next.body);
    setSave((previous) => saveReducer(previous, { type: "edit" }));
  };

  const wrap = (marker: string) => {
    const field = bodyRef.current;
    if (!field) return;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    const selected = body.slice(start, end) || t.journal.text;
    change({ body: `${body.slice(0, start)}${marker}${selected}${marker}${body.slice(end)}` });
    field.focus();
  };

  const onDelete = async () => {
    if (!id) {
      router.push("/journal");
      return;
    }
    if (!window.confirm(t.journal.deleteConfirm)) return;
    await remove.mutateAsync(id);
    toast({ title: t.journal.undoDelete, tone: "info" });
    router.push("/journal");
  };

  const blocks = React.useMemo(() => parseMarkdown(body), [body]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 pb-24">
      <SetPageTitle title={id ? t.journal.editor : t.journal.newTitle} />
      <h1 className="sr-only">{id ? t.journal.editor : t.journal.newTitle}</h1>

      <div className="flex items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/journal">
            <ArrowLeft aria-hidden="true" className="size-4" />
            {t.common.back}
          </Link>
        </Button>
        <p aria-live="polite" className="text-sm text-fg-muted">
          {save.status === "saving"
            ? t.journal.saving
            : save.status === "error"
              ? t.journal.notSaved
              : save.savedAt
                ? t.journal.savedAt.replace("{time}", save.savedAt)
                : ""}
        </p>
        <div className="flex items-center gap-1">
          {save.status === "error" ? (
            <Button size="sm" variant="secondary" onClick={() => void persist({ title, body })}>
              {t.common.retry}
            </Button>
          ) : null}
          <IconButton label={t.common.delete} onClick={() => void onDelete()}>
            <Trash2 aria-hidden="true" />
          </IconButton>
        </div>
      </div>

      {prompt ? (
        <Card className="border-line-strong">
          <p className="text-sm text-fg-secondary">
            {t.journal.question}: <span className="text-fg">{prompt}</span>
          </p>
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label={t.journal.date} htmlFor="entry-date">
          <Input id="entry-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </FormField>
        <FormField label={t.journal.kind} htmlFor="entry-kind">
          <Select value={kind ?? "note"} onValueChange={(value) => setKind(value as JournalKind)}>
            <SelectTrigger aria-label={t.journal.kind}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(t.journal.kindsLabels).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>

      <FormField label={t.journal.title} htmlFor="entry-title">
        <Input
          id="entry-title"
          value={title}
          onChange={(event) => change({ title: event.target.value })}
          placeholder={t.journal.emptyHint}
        />
      </FormField>

      <div className="flex flex-wrap items-center gap-1">
        <IconButton label="bold" onClick={() => wrap("**")}>
          <Bold aria-hidden="true" />
        </IconButton>
        <IconButton label="italic" onClick={() => wrap("_")}>
          <Italic aria-hidden="true" />
        </IconButton>
        <IconButton label="quote" onClick={() => change({ body: `${body}\n> ` })}>
          <Quote aria-hidden="true" />
        </IconButton>
        <IconButton label="list" onClick={() => change({ body: `${body}\n- ` })}>
          <List aria-hidden="true" />
        </IconButton>
        <Button size="sm" variant="ghost" onClick={() => setPreview((value) => !value)}>
          {preview ? <Pencil aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
          {preview ? t.journal.editor : t.journal.summary}
        </Button>
      </div>

      {preview ? (
        <Card className="flex flex-col gap-2">
          {blocks.map((block, index) => {
            if (block.type === "heading") {
              return (
                <p key={index} className="font-display text-lg text-fg">
                  {block.inlines.map((inline) => inline.text).join("")}
                </p>
              );
            }
            if (block.type === "quote") {
              return (
                <blockquote key={index} className="border-l-2 border-accent pl-3 text-sm text-fg-secondary">
                  {block.inlines.map((inline) => inline.text).join("")}
                </blockquote>
              );
            }
            if (block.type === "list") {
              return (
                <ul key={index} className="list-disc pl-5 text-sm text-fg-secondary">
                  {block.items.map((item, itemIndex) => (
                    <li key={itemIndex}>{item.map((inline) => inline.text).join("")}</li>
                  ))}
                </ul>
              );
            }
            return (
              <p key={index} className="text-sm whitespace-pre-wrap text-fg-secondary">
                {block.inlines.map((inline) => inline.text).join("")}
              </p>
            );
          })}
        </Card>
      ) : (
        <FormField label={t.journal.text} htmlFor="entry-body">
          <Textarea
            id="entry-body"
            ref={bodyRef}
            value={body}
            onChange={(event) => change({ body: event.target.value })}
            rows={12}
            className="min-h-48"
          />
        </FormField>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label={t.journal.tags} htmlFor="entry-tags" hint={t.journal.hasEntries}>
          <Input
            id="entry-tags"
            value={tags}
            onChange={(event) => setTags(event.target.value)}
            placeholder={t.journal.tagsPlaceholder}
          />
        </FormField>
        <FormField label={t.journal.mood} htmlFor="entry-mood">
          <MoodScale value={mood} onChange={setMood} />
        </FormField>
      </div>

      <PrivacyPanel
        visibility={visibility}
        aiAccess={aiAccess}
        onChange={(next) => {
          setVisibility(next.visibility);
          setAiAccess(next.aiAccess);
        }}
      />

      <div className="flex justify-end">
        <Button
          variant="secondary"
          onClick={() =>
            toast({ title: t.journal.shareToInbox, description: t.common.demo, tone: "info" })
          }
        >
          {t.journal.shareToInbox}
        </Button>
      </div>
    </div>
  );
}

/**
 * Обгортка редактора: завантажує наявний запис і передає його формі як початкові
 * значення. Ключ змушує React створити форму заново, коли змінюється запис.
 */
export function JournalEditorScreen({ entryId }: { entryId: string | null }) {
  const t = useT();
  const existing = useJournalEntry(entryId);

  if (entryId && existing.isLoading) {
    return <p className="text-sm text-fg-muted">…</p>;
  }

  if (entryId && existing.isError) {
    return <p className="text-sm text-danger">{t.journal.openFailed}</p>;
  }

  return <EntryForm key={entryId ?? "new"} entry={existing.data ?? null} />;
}
