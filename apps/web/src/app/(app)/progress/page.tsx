import type { Metadata } from "next";

import { PageHeader } from "@/components/patterns/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { getDictionary } from "@/i18n";
import { IMPLEMENTED_MODULE_IDS } from "@/lib/implemented";
import { registry, type RoadmapPhase } from "@/lib/registry";

export function generateMetadata(): Metadata {
  return { title: getDictionary().progress.title };
}

/** Скільки модулів уже обслуговує Laravel: `NEXT_PUBLIC_REAL_MODULES`, як і в шві мок↔API. */
function realModules(): Set<string> {
  return new Set(
    (process.env.NEXT_PUBLIC_REAL_MODULES ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
  );
}

const PHASE_LABELS: Record<RoadmapPhase["status"], "done" | "now" | "next" | "later"> = {
  done: "done",
  now: "now",
  next: "next",
  later: "later",
};

/*
 * Службова сторінка «Поступ» (T-306). Усе береться з контракту `modules.json`:
 * статуси зрізів змінює лід після рев'ю, а не код застосунку.
 */
export default function ProgressPage() {
  const t = getDictionary();
  const total = registry.modules.length;
  const working = registry.modules.filter((entry) => IMPLEMENTED_MODULE_IDS.includes(entry.id)).length;
  const real = realModules();
  const onRealData = registry.modules.filter((entry) => real.has(entry.id)).length;
  const phases = registry.roadmap;
  const share = total === 0 ? 0 : Math.round((working / total) * 100);

  return (
    <>
      <PageHeader
        eyebrow={t.progress.eyebrow}
        title={t.progress.title}
        description={t.progress.subtitle}
      />

      <Card>
        <div className="ms-grid ms-cols-2">
          <div className="ms-stat">
            <span className="ms-num">{`${working} ${t.map.readyOf} ${total}`}</span>
            <span className="ms-small">{t.progress.workingHint}</span>
          </div>
          <div className="ms-stat">
            <span className="ms-num">{`${onRealData} ${t.map.readyOf} ${total}`}</span>
            <span className="ms-small">{t.progress.realHint}</span>
          </div>
        </div>
        <div
          className="ms-progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={share}
          aria-label={t.progress.workingHint}
          style={{ "--v": `${share}%` } as React.CSSProperties}
        >
          <i />
        </div>
      </Card>

      <Card>
        <h2 className="ms-h2">{t.progress.path}</h2>
        <div>
          {phases.map((phase, index) => {
            const status = PHASE_LABELS[phase.status] ?? "later";
            const badgeTone = status === "done" ? "success" : status === "now" ? "accent" : status === "next" ? "moon" : "neutral";
            return (
              <div key={phase.id} className="ms-phase">
                <span className={`ms-phase-dot${status === "done" ? " is-done" : status === "now" ? " is-now" : ""}`}>
                  {status === "done" ? "✓" : index + 1}
                </span>
                <div className="ms-row-body">
                  <span className="ms-row-title">{phase.title_uk}</span>
                  <span className="ms-row-meta">{phase.result_uk}</span>
                </div>
                <Badge tone={badgeTone}>{t.progress.status[status]}</Badge>
              </div>
            );
          })}
        </div>
        <p className="ms-small">{t.progress.statusNote}</p>
      </Card>
    </>
  );
}
