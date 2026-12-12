"use client";

import * as React from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { FormField, PrivacyPanel, type AiAccess, type Visibility } from "@/components/patterns/F1";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input, Textarea } from "@/components/ui/Input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { IconButton } from "@/components/ui/IconButton";
import { useToast } from "@/components/ui/Toast";
import { useCreateGoal, useUpdateGoal, type Goal } from "@/features/growth/api";
import { moveItem } from "@/features/growth/lib/goals";
import { useT } from "@/i18n/useT";

/*
 * Одна форма на створення й редагування цілі (T-143): назва, «Навіщо мені це?»,
 * горизонт, сфера, дата, кроки з порядком і датами, PrivacyPanel.
 * На телефоні DialogContent займає майже весь екран, тому окрема панель не потрібна.
 */

interface StepRow {
  id: string | null;
  title: string;
  done: boolean;
  dueDate: string;
}

interface FormState {
  title: string;
  why: string;
  horizon: "long" | "short";
  area: string;
  targetDate: string;
  steps: StepRow[];
  visibility: Visibility;
  aiAccess: AiAccess;
}

const emptyForm: FormState = {
  title: "",
  why: "",
  horizon: "long",
  area: "",
  targetDate: "",
  steps: [],
  visibility: "private",
  aiAccess: "none",
};

function goalToForm(goal: Goal): FormState {
  return {
    title: goal.title,
    why: goal.why ?? "",
    horizon: goal.horizon,
    area: goal.area ?? "",
    targetDate: goal.target_date ?? "",
    steps: goal.milestones.map((milestone) => ({
      id: milestone.id,
      title: milestone.title,
      done: milestone.done,
      dueDate: milestone.due_date ?? "",
    })),
    visibility: (goal.visibility as Visibility) ?? "private",
    aiAccess: (goal.ai_access as AiAccess) ?? "none",
  };
}

export function GoalForm({
  goal,
  onClose,
}: {
  goal: Goal | null;
  onClose: () => void;
}) {
  const t = useT();
  const { toast } = useToast();
  const create = useCreateGoal();
  const update = useUpdateGoal();
  const [form, setForm] = React.useState<FormState>(() => (goal ? goalToForm(goal) : emptyForm));
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const seed = React.useRef(0);

  const pending = create.isPending || update.isPending;

  const patch = (next: Partial<FormState>) => setForm((previous) => ({ ...previous, ...next }));

  const addStep = () => {
    seed.current += 1;
    patch({ steps: [...form.steps, { id: null, title: "", done: false, dueDate: "" }] });
  };

  const setStep = (index: number, next: Partial<StepRow>) => {
    patch({ steps: form.steps.map((step, position) => (position === index ? { ...step, ...next } : step)) });
  };

  const moveStep = (index: number, delta: number) => patch({ steps: moveItem(form.steps, index, delta) });

  const removeStep = (index: number) => patch({ steps: form.steps.filter((_, position) => position !== index) });

  const submit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    setErrors({});
    const payload = {
      title: form.title.trim(),
      why: form.why.trim() || null,
      horizon: form.horizon,
      area: form.area.trim() || null,
      target_date: form.targetDate || null,
      milestones: form.steps
        .filter((step) => step.title.trim().length > 0)
        .map((step, index) => ({
          id: step.id ?? `local-${seed.current}-${index}`,
          title: step.title.trim(),
          done: step.done,
          due_date: step.dueDate || null,
        })),
      visibility: form.visibility,
      ai_access: form.aiAccess,
    };
    try {
      if (goal) {
        await update.mutateAsync({ id: goal.id, patch: payload });
      } else {
        await create.mutateAsync(payload);
      }
      onClose();
    } catch (error) {
      const problem = (error as { problem?: { errors?: Record<string, string[]> } }).problem;
      if (problem?.errors) {
        const next: Record<string, string> = {};
        for (const [key, messages] of Object.entries(problem.errors)) {
          next[key] = messages[0] ?? t.common.errorTitle;
        }
        setErrors(next);
      }
      toast({ title: t.goals.saveError, tone: "danger" });
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent>
        <DialogTitle>{goal ? t.goals.formEdit : t.goals.formNew}</DialogTitle>
        <DialogDescription>{t.goals.formHint}</DialogDescription>
        <form className="flex flex-col gap-4" onSubmit={(event) => void submit(event)}>
          <FormField label={t.goals.formTitle} htmlFor="goal-title" error={errors.title}>
            <Input
              id="goal-title"
              value={form.title}
              onChange={(event) => patch({ title: event.target.value })}
              placeholder={t.goals.titlePlaceholder}
              autoComplete="off"
            />
          </FormField>

          <FormField label={t.growth.why} htmlFor="goal-why" error={errors.why}>
            <Textarea
              id="goal-why"
              rows={2}
              value={form.why}
              onChange={(event) => patch({ why: event.target.value })}
              placeholder={t.goals.whyPlaceholder}
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={t.goals.formHorizon} htmlFor="goal-horizon" error={errors.horizon}>
              <Select
                value={form.horizon}
                onValueChange={(value) => patch({ horizon: value as FormState["horizon"] })}
              >
                <SelectTrigger id="goal-horizon" aria-label={t.goals.formHorizon}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="long">{t.growth.longGoals}</SelectItem>
                  <SelectItem value="short">{t.growth.shortGoals}</SelectItem>
                </SelectContent>
              </Select>
            </FormField>

            <FormField label={t.goals.formArea} htmlFor="goal-area" error={errors.area}>
              <Input
                id="goal-area"
                value={form.area}
                onChange={(event) => patch({ area: event.target.value })}
                placeholder={t.goals.areaPlaceholder}
              />
            </FormField>
          </div>

          <FormField label={t.goals.targetDate} htmlFor="goal-date" error={errors.target_date}>
            <Input
              id="goal-date"
              type="date"
              value={form.targetDate}
              onChange={(event) => patch({ targetDate: event.target.value })}
            />
          </FormField>

          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-fg">{t.growth.milestones}</span>
              <Button type="button" variant="ghost" size="sm" onClick={addStep}>
                {t.goals.stepAdd}
              </Button>
            </div>
            {form.steps.length === 0 ? (
              <p className="text-xs text-fg-secondary">{t.goals.noSteps}</p>
            ) : (
              <ul className="flex flex-col gap-2" data-testid="goal-form-steps">
                {form.steps.map((step, index) => (
                  <li key={step.id ?? `new-${index}`} className="flex items-end gap-1">
                    <div className="flex flex-1 flex-col gap-1">
                      <Input
                        aria-label={`${t.goals.stepTitle} ${index + 1}`}
                        value={step.title}
                        onChange={(event) => setStep(index, { title: event.target.value })}
                        placeholder={t.goals.milestonePlaceholder}
                      />
                    </div>
                    <Input
                      aria-label={`${t.goals.stepDate} ${index + 1}`}
                      type="date"
                      className="w-36"
                      value={step.dueDate}
                      onChange={(event) => setStep(index, { dueDate: event.target.value })}
                    />
                    <IconButton
                      label={`${t.goals.stepUp}: ${step.title || index + 1}`}
                      onClick={() => moveStep(index, -1)}
                      disabled={index === 0}
                    >
                      <ChevronUp aria-hidden="true" className="size-4" strokeWidth={1.5} />
                    </IconButton>
                    <IconButton
                      label={`${t.goals.stepDown}: ${step.title || index + 1}`}
                      onClick={() => moveStep(index, 1)}
                      disabled={index === form.steps.length - 1}
                    >
                      <ChevronDown aria-hidden="true" className="size-4" strokeWidth={1.5} />
                    </IconButton>
                    <IconButton
                      label={`${t.goals.stepRemove}: ${step.title || index + 1}`}
                      onClick={() => removeStep(index)}
                    >
                      <X aria-hidden="true" className="size-4" strokeWidth={1.5} />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <PrivacyPanel
            visibility={form.visibility}
            aiAccess={form.aiAccess}
            onChange={(next) => patch({ visibility: next.visibility, aiAccess: next.aiAccess })}
            idPrefix="goal-form"
          />

          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              {t.common.cancel}
            </Button>
            <Button type="submit" size="sm" loading={pending}>
              {t.common.save}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
