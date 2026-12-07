"use client";

import * as React from "react";
import { RotateCw } from "lucide-react";
import { PageHeader, SectionHeading } from "@/components/patterns/PageHeader";
import { ErrorState, InfoState } from "@/components/patterns/States";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton, SkeletonText } from "@/components/ui/Skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/Select";
import { useMe } from "@/features/me/api";
import { useToday } from "@/features/today/api";
import { useT } from "@/i18n/useT";
import { SCENARIO_COOKIE, type Scenario } from "@/mocks/scenarios";

const scenarios: { value: Scenario; labelKey: "default" | "empty" | "error" | "slow" }[] = [
  { value: "default", labelKey: "default" },
  { value: "empty", labelKey: "empty" },
  { value: "error", labelKey: "error" },
  { value: "slow", labelKey: "slow" },
];

/** Службова сторінка: показує відповіді GET /me і GET /today, отримані через хуки. */
export default function DesignDataPage() {
  const t = useT();
  const [scenario, setScenario] = React.useState<Scenario>("default");
  const me = useMe();
  const today = useToday();

  const changeScenario = (value: string) => {
    const next = (scenarios.find((item) => item.value === value)?.value ?? "default") as Scenario;
    setScenario(next);
    document.cookie = `${SCENARIO_COOKIE}=${next}; path=/; max-age=3600`;
    void me.refetch();
    void today.refetch();
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={<span className="font-mono text-xs">/design/data</span>}
        title={t.data.title}
        description={t.data.subtitle}
        actions={
          <>
            <div className="w-52">
              <Select value={scenario} onValueChange={changeScenario}>
                <SelectTrigger aria-label={t.data.scenario}>
                  <SelectValue>{t.data.scenarios[scenario]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {scenarios.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {t.data.scenarios[item.labelKey]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                void me.refetch();
                void today.refetch();
              }}
            >
              <RotateCw aria-hidden="true" className="size-4" strokeWidth={1.5} />
              {t.data.refresh}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <CardHeader>
            <CardTitle>{t.data.me}</CardTitle>
          </CardHeader>
          <CardContent>
            {me.isPending ? (
              <SkeletonText lines={4} />
            ) : me.isError ? (
              <ErrorState onRetry={() => void me.refetch()} />
            ) : (
              <>
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <dt className="text-fg-muted">name</dt>
                  <dd className="text-fg">{me.data.name}</dd>
                  <dt className="text-fg-muted">locale</dt>
                  <dd className="font-mono text-fg">{me.data.locale}</dd>
                  <dt className="text-fg-muted">theme</dt>
                  <dd className="font-mono text-fg">{me.data.theme}</dd>
                  <dt className="text-fg-muted">workspace</dt>
                  <dd className="text-fg">
                    {me.data.workspace.name} · <span className="font-mono">{me.data.workspace.role}</span>
                  </dd>
                </dl>
                <details className="text-sm text-fg-secondary">
                  <summary className="cursor-pointer text-fg-muted">{t.data.raw}</summary>
                  <pre className="mt-2 overflow-x-auto rounded-sm bg-canvas p-3 font-mono text-xs">
                    {JSON.stringify(me.data, null, 2)}
                  </pre>
                </details>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col gap-3">
          <CardHeader>
            <CardTitle>{t.data.today}</CardTitle>
          </CardHeader>
          <CardContent>
            {today.isPending ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-5 w-1/2" />
                <SkeletonText lines={5} />
              </div>
            ) : today.isError ? (
              <ErrorState onRetry={() => void today.refetch()} />
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral" className="font-mono">
                    {today.data.date}
                  </Badge>
                  <span className="text-sm text-fg-secondary">{today.data.greeting}</span>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <dt className="text-fg-muted">tasks</dt>
                  <dd className="text-fg">{today.data.tasks.length}</dd>
                  <dt className="text-fg-muted">habits</dt>
                  <dd className="text-fg">{today.data.habits.length}</dd>
                  <dt className="text-fg-muted">goals</dt>
                  <dd className="text-fg">{today.data.goals.length}</dd>
                  <dt className="text-fg-muted">recommendations</dt>
                  <dd className="text-fg">{today.data.recommendations.length}</dd>
                </dl>
                <details className="text-sm text-fg-secondary">
                  <summary className="cursor-pointer text-fg-muted">{t.data.raw}</summary>
                  <pre className="mt-2 max-h-72 overflow-auto rounded-sm bg-canvas p-3 font-mono text-xs">
                    {JSON.stringify(today.data, null, 2)}
                  </pre>
                </details>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <SectionHeading title={t.data.scenario} description={t.data.subtitle} level={3} />
      <InfoState title={t.design.dataPage} description={t.data.subtitle} />
    </div>
  );
}
