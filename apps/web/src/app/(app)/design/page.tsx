"use client";

import * as React from "react";
import { ArrowRight, Plus, Search } from "lucide-react";
import { PageHeader, SectionHeading } from "@/components/patterns/PageHeader";
import { EmptyState, ErrorState, InfoState } from "@/components/patterns/States";
import { AiBadge, PrivacyBadge, StatCard } from "@/components/patterns/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import {
  Avatar,
  Progress,
  Separator,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/Data";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/Dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { IconButton } from "@/components/ui/IconButton";
import { Input, Textarea } from "@/components/ui/Input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/Select";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/Sheet";
import { Skeleton, SkeletonText } from "@/components/ui/Skeleton";
import { Chip, Segment } from "@/components/ui/Chip";
import { ProgressBar, RoundCheck } from "@/components/patterns/F1";
import { Checkbox, Switch } from "@/components/ui/Toggle";
import { useToast } from "@/components/ui/Toast";
import { WorldSign, isWorldId } from "@/components/worlds/WorldSign";
import { useT } from "@/i18n/useT";
import { countLabel, formatDateLong } from "@/i18n/format";
import { registry } from "@/lib/registry";
import { cn } from "@/lib/utils";

function Swatch({ name, className }: { name: string; className: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={cn("size-8 rounded-sm border border-line-strong", className)} aria-hidden="true" />
      <span className="font-mono text-xs text-fg-secondary">{name}</span>
    </div>
  );
}

function FontSample({ label, className, sample }: { label: string; className: string; sample: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs uppercase tracking-wide text-fg-muted">{label}</span>
      <span className={cn("text-xl leading-snug text-fg", className)}>{sample}</span>
    </div>
  );
}

export default function DesignPage() {
  const t = useT();
  const { toast } = useToast();
  const [checked, setChecked] = React.useState(true);
  const [chip, setChip] = React.useState<string>(t.design.layerChips[0]);
  const [segment, setSegment] = React.useState<"feed" | "summary">("feed");
  const [habit, setHabit] = React.useState(true);
  const [switched, setSwitched] = React.useState(false);

  const samples = [
    { key: "4xl", className: "text-4xl leading-tight", size: "3rem" },
    { key: "3xl", className: "text-3xl leading-tight", size: "2.25rem" },
    { key: "2xl", className: "text-2xl leading-snug", size: "1.75rem" },
    { key: "xl", className: "text-xl leading-snug", size: "1.375rem" },
    { key: "lg", className: "text-lg", size: "1.125rem" },
    { key: "base", className: "text-base", size: "1rem" },
    { key: "sm", className: "text-sm text-fg-secondary", size: "0.875rem" },
    { key: "xs", className: "text-xs text-fg-muted", size: "0.75rem" },
  ] as const;

  return (
    <div className="flex flex-col gap-9">
      <PageHeader
        eyebrow={<span className="font-mono text-xs">/design</span>}
        title={t.design.title}
        description={t.design.subtitle}
        actions={
          <Button size="sm" variant="secondary" onClick={() => toast({ title: t.palette.savedDemo })}>
            <Plus aria-hidden="true" className="size-4" strokeWidth={1.5} />
            {t.palette.note}
          </Button>
        }
      />

      <section className="flex flex-col gap-4">
        <SectionHeading title={t.design.palette} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardTitle className="mb-3 text-base">{t.common.appName}</CardTitle>
            <div className="flex flex-col gap-2">
              <Swatch name="--ms-bg-base" className="bg-canvas" />
              <Swatch name="--ms-bg-surface" className="bg-surface" />
              <Swatch name="--ms-bg-elevated" className="bg-elevated" />
              <Swatch name="--ms-bg-overlay" className="bg-overlay" />
            </div>
          </Card>
          <Card>
            <CardTitle className="mb-3 text-base">{t.design.typography}</CardTitle>
            <div className="flex flex-col gap-2">
              <span className="text-fg">--ms-text-primary</span>
              <span className="text-fg-secondary">--ms-text-secondary</span>
              <span className="text-fg-muted">--ms-text-muted</span>
              <span className="text-accent">--ms-accent-primary</span>
              <span className="text-violet">--ms-accent-violet</span>
              <span className="text-moon">--ms-accent-moon</span>
            </div>
          </Card>
          <Card>
            <CardTitle className="mb-3 text-base">{t.design.controls}</CardTitle>
            <div className="flex flex-col gap-2">
              <Swatch name="--ms-border-subtle" className="bg-line" />
              <Swatch name="--ms-border-strong" className="bg-line-strong" />
              <Swatch name="--ms-border-control" className="bg-line-control" />
              <Swatch name="--ms-accent-primary-hover" className="bg-accent-hover" />
            </div>
          </Card>
          <Card>
            <CardTitle className="mb-3 text-base">{t.design.data}</CardTitle>
            <div className="flex flex-col gap-2">
              <Swatch name="--ms-state-success" className="bg-success" />
              <Swatch name="--ms-state-warning" className="bg-warning" />
              <Swatch name="--ms-state-danger" className="bg-danger" />
              <Swatch name="--ms-state-info" className="bg-info" />
            </div>
          </Card>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading title={t.design.typography} />
        <Card className="flex flex-col gap-3">
          {samples.map((sample) => (
            <span key={sample.key} className={sample.className}>
              {t.design.sizes[sample.key]} · {sample.size}
            </span>
          ))}
        </Card>
        <Card className="flex flex-col gap-4">
          <p className="text-sm text-fg-secondary">{t.design.letters}</p>
          <FontSample
            label={t.design.fontDisplay}
            className="font-display text-2xl"
            sample={t.design.lettersSample}
          />
          <FontSample label={t.design.fontUi} className="font-ui" sample={t.design.lettersSample} />
          <FontSample label={t.design.fontMono} className="font-mono" sample={t.design.lettersSample} />
        </Card>
        <Card className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-fg-muted">{t.design.dateSample}</span>
          <span className="text-lg text-fg">{formatDateLong("2026-12-07")}</span>
          <span className="text-xs uppercase tracking-wide text-fg-muted">{t.design.countSample}</span>
          <span className="text-lg text-fg">
            {countLabel(3, [t.units.entry.one, t.units.entry.few, t.units.entry.many])}
            {" · "}
            {countLabel(5, [t.units.task.one, t.units.task.few, t.units.task.many])}
          </span>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading title={t.design.signs} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {registry.worlds.map((world) => (
            <Card key={world.id} className="flex flex-col items-center gap-2 py-5">
              <WorldSign
                world={isWorldId(world.id) ? world.id : "self"}
                size={32}
                title={world.title_uk}
                className="text-accent"
              />
              <span className="text-sm text-fg-secondary">{world.title_uk}</span>
            </Card>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading title={t.design.buttons} />
        <Card className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button>{t.design.variants.primary}</Button>
            <Button variant="secondary">{t.design.variants.secondary}</Button>
            <Button variant="ghost">{t.design.variants.ghost}</Button>
            <Button variant="danger">{t.design.variants.danger}</Button>
            <Button loading>{t.design.variants.loading}</Button>
            <Button disabled>{t.design.variants.disabled}</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm">{t.design.variants.small}</Button>
            <Button size="md">{t.design.variants.medium}</Button>
            <Button size="lg">{t.design.variants.large}</Button>
            <IconButton label={t.design.actions.search} variant="secondary" size="sm">
              <Search aria-hidden="true" className="size-4" strokeWidth={1.5} />
            </IconButton>
            <IconButton label={t.design.actions.next} variant="ghost">
              <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
            </IconButton>
          </div>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading title={t.design.layer} />
        <div className="ms-grid ms-cols-2">
          <Card variant="hero">
            <p className="ms-eyebrow">{t.design.layerHero}</p>
            <p className="ms-quote">«{t.design.layerHeroText}»</p>
            <p className="ms-small">{t.design.layerSurfaces}</p>
          </Card>
          <Card variant="ai">
            <span className="ms-badge ms-badge--ai">{t.design.layerAi}</span>
            <p className="ms-text">{t.design.layerAiText}</p>
            <p className="ms-why">{t.design.layerAiWhy}</p>
          </Card>
        </div>
        <Card variant="quiet">
          <div className="ms-grid ms-cols-3">
            <div className="ms-stat">
              <span className="ms-num">18</span>
              <span className="ms-small">{t.design.layerQuiet}</span>
            </div>
            <div className="ms-stat">
              <span className="ms-num">5</span>
              <span className="ms-small">{t.design.countSample}</span>
            </div>
            <div className="ms-stat">
              <span className="ms-num">{t.design.dateSample}</span>
              <span className="ms-small">{t.design.layerQuiet}</span>
            </div>
          </div>
        </Card>
        <Card className="flex flex-col gap-4">
          <div className="ms-inline" role="group" aria-label={t.design.layerChips[0]}>
            {t.design.layerChips.map((label) => (
              <Chip key={label} pressed={chip === label} onClick={() => setChip(label)}>
                {label}
              </Chip>
            ))}
          </div>
          <div className="ms-inline">
            <Segment
              label={t.journal.title}
              value={segment}
              onChange={setSegment}
              items={[
                { value: "feed", label: t.journal.feed },
                { value: "summary", label: t.journal.summary },
              ]}
            />
            <span className="grid size-11 place-content-center">
              <RoundCheck
                checked={habit}
                label={t.design.layerCheckLabel}
                onToggle={() => setHabit((value) => !value)}
              />
            </span>
            <span className="ms-week" aria-hidden="true">
              {t.journal.weekdays.map((day, index) => (
                <i key={`${day}-${index}`} className={index < 4 ? "on" : index === 5 ? "today" : ""}>
                  {day}
                </i>
              ))}
            </span>
            <span className="ms-ring" style={{ "--v": 60 } as React.CSSProperties}>
              <span>3/5</span>
            </span>
          </div>
          <ProgressBar value={0.6} label={t.design.layerProgressLabel} />
          <div className="ms-inline">
            <span className="ms-badge">{t.design.layerBadges}</span>
            <Badge tone="accent">{t.design.variants.primary}</Badge>
            <Badge tone="violet">{t.design.layerAi}</Badge>
            <Badge tone="moon">Telegram</Badge>
            <Badge tone="success">{t.map.ready}</Badge>
            <Badge tone="warning">{t.map.stub}</Badge>
          </div>
          <p className="ms-lead">{t.design.lettersSample}</p>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading title={t.design.controls} />
        <div className="grid gap-3 lg:grid-cols-2">
          <Card className="flex flex-col gap-3">
            <Input placeholder={t.design.fields.text} aria-label={t.design.fields.text} />
            <Input
              placeholder={t.design.fields.invalid}
              aria-label={t.design.fields.invalidLabel}
              invalid
            />
            <Input
              placeholder={t.design.fields.disabled}
              aria-label={t.design.fields.disabledLabel}
              disabled
            />
            <Textarea placeholder={t.design.fields.textarea} aria-label={t.design.fields.textarea} />
            <Select defaultValue="a">
              <SelectTrigger aria-label={t.design.fields.select}>
                <SelectValue placeholder={t.design.fields.selectPlaceholder}>
                  {t.design.fields.optionA}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="a">{t.design.fields.optionA}</SelectItem>
                <SelectItem value="b">{t.design.fields.optionB}</SelectItem>
                <SelectItem value="c">{t.design.fields.optionC}</SelectItem>
              </SelectContent>
            </Select>
          </Card>
          <Card className="flex flex-col gap-4">
            <label className="flex items-center gap-3 text-sm text-fg">
              <Checkbox checked={checked} onCheckedChange={(value) => setChecked(value === true)} />
              {t.design.fields.checkbox}
            </label>
            <label className="flex items-center gap-3 text-sm text-fg">
              <Switch checked={switched} onCheckedChange={setSwitched} />
              {t.design.fields.switch}
            </label>
            <div className="flex items-center gap-3">
              <Avatar initials={t.common.initials} label={t.design.fields.avatarLabel} />
              <div className="flex-1">
                <Progress value={switched ? 70 : 35} label={t.design.fields.progressLabel} />
              </div>
            </div>
            <Separator />
            <div className="flex flex-wrap gap-2">
              <Badge>neutral</Badge>
              <Badge tone="accent">accent</Badge>
              <Badge tone="violet">violet</Badge>
              <Badge tone="moon">moon</Badge>
              <Badge tone="success">success</Badge>
              <Badge tone="warning">warning</Badge>
              <Badge tone="danger">danger</Badge>
              <Badge tone="info">info</Badge>
            </div>
            <PrivacyBadge visibility="shared" aiAccess="summary" />
            <AiBadge />
          </Card>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading title={t.design.overlays} />
        <Card className="flex flex-wrap items-center gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary" size="sm">
                Dialog
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>{t.design.dialog.title}</DialogTitle>
              <DialogDescription>{t.design.dialog.description}</DialogDescription>
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="ghost" size="sm">
                  {t.common.cancel}
                </Button>
                <Button size="sm">{t.design.dialog.confirm}</Button>
              </div>
            </DialogContent>
          </Dialog>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="secondary" size="sm">
                Sheet
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetTitle>{t.design.sheet.title}</SheetTitle>
              <SheetDescription>{t.design.sheet.description}</SheetDescription>
            </SheetContent>
          </Sheet>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="sm">
                DropdownMenu
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>{t.design.menu.label}</DropdownMenuLabel>
              <DropdownMenuItem>{t.design.menu.first}</DropdownMenuItem>
              <DropdownMenuItem>{t.design.menu.second}</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>{t.design.menu.remove}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="sm">
                  Tooltip
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t.design.tooltip}</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              toast({ title: t.palette.savedDemo, description: t.design.feedback, tone: "success" })
            }
          >
            Toast
          </Button>
        </Card>

        <Card className="flex flex-col gap-3">
          <Tabs defaultValue="one">
            <TabsList>
              <TabsTrigger value="one">{t.design.tabs.one}</TabsTrigger>
              <TabsTrigger value="two">{t.design.tabs.two}</TabsTrigger>
              <TabsTrigger value="three">{t.design.tabs.three}</TabsTrigger>
            </TabsList>
            <TabsContent value="one">{t.design.tabs.oneContent}</TabsContent>
            <TabsContent value="two">{t.design.tabs.twoContent}</TabsContent>
            <TabsContent value="three">{t.design.tabs.threeContent}</TabsContent>
          </Tabs>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading title={t.design.states} />
        <div className="grid gap-3 lg:grid-cols-2">
          <Card className="flex flex-col gap-3">
            <span className="text-xs uppercase tracking-wide text-fg-muted">{t.statuses.loading}</span>
            <Skeleton className="h-6 w-1/2" />
            <SkeletonText lines={3} />
            <Skeleton className="h-24 w-full" />
          </Card>
          <EmptyState
            title={t.empty.title}
            description={t.empty.description}
            actionLabel={t.empty.action}
            onAction={() => toast({ title: t.palette.savedDemo })}
          />
          <ErrorState onRetry={() => toast({ title: t.common.retry })} />
          <InfoState title={t.ai.comingSoon} description={t.ai.stubMessage} />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard
            label={t.map.modulesTotal}
            value={String(registry.modules.length)}
            hint={t.map.legendInterface}
          />
          <StatCard
            label={t.map.worldsTotal}
            value={String(registry.worlds.length)}
            hint={t.map.readyHint}
          />
          <StatCard
            label={t.map.modulesTotal}
            value={String(registry.modules.length)}
            hint={t.map.legendData}
          />
        </div>
        <Card>
          <CardHeader>
            <CardTitle>{t.design.card.title}</CardTitle>
            <CardDescription>{t.design.card.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-fg-secondary">{t.design.card.body}</p>
          </CardContent>
          <CardFooter>
            <Button size="sm" variant="secondary">
              {t.design.actions.action}
            </Button>
          </CardFooter>
        </Card>
      </section>
    </div>
  );
}
