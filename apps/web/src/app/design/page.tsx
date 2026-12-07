"use client";

import * as React from "react";
import { ArrowRight, Plus, Search } from "lucide-react";
import { PageHeader, SectionHeading } from "@/components/patterns/PageHeader";
import { EmptyState, ErrorState, InfoState } from "@/components/patterns/States";
import { AiBadge, PrivacyBadge, StatCard } from "@/components/patterns/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/Card";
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
import { Checkbox, Switch } from "@/components/ui/Toggle";
import { useToast } from "@/components/ui/Toast";
import { WorldSign, type WorldId } from "@/components/worlds/WorldSign";
import { useT } from "@/i18n/useT";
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

const worlds: { id: WorldId; title: string }[] = [
  { id: "self", title: "Я" },
  { id: "knowledge", title: "Знання" },
  { id: "creation", title: "Творчість" },
  { id: "people", title: "Люди" },
  { id: "outer", title: "Назовні" },
  { id: "system", title: "Система" },
];

export default function DesignPage() {
  const t = useT();
  const { toast } = useToast();
  const [checked, setChecked] = React.useState(true);
  const [switched, setSwitched] = React.useState(false);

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
        <SectionHeading title={t.design.palette} description={t.design.subtitle} />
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
            <CardTitle className="mb-3 text-base">{t.data.me}</CardTitle>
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
            <CardTitle className="mb-3 text-base">{t.statuses.filled}</CardTitle>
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
          <span className="text-4xl leading-tight">Обкладинка · 3rem</span>
          <span className="text-3xl leading-tight">Заголовок сторінки · 2.25rem</span>
          <span className="text-2xl leading-snug">Заголовок розділу · 1.75rem</span>
          <span className="text-xl leading-snug">Підзаголовок · 1.375rem</span>
          <span className="text-lg">Вступ · 1.125rem</span>
          <span className="text-base">Основний текст · 1rem</span>
          <span className="text-sm text-fg-secondary">Дрібний текст · 0.875rem</span>
          <span className="text-xs text-fg-muted">Підпис · 0.75rem</span>
        </Card>
        <Card className="flex flex-col gap-4">
          <p className="text-sm text-fg-secondary">{t.design.letters}</p>
          <FontSample label={t.design.fontDisplay} className="font-display text-2xl" sample={t.design.lettersSample} />
          <FontSample label={t.design.fontUi} className="font-ui" sample={t.design.lettersSample} />
          <FontSample label={t.design.fontMono} className="font-mono" sample={t.design.lettersSample} />
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading title={t.design.signs} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {worlds.map((world) => (
            <Card key={world.id} className="flex flex-col items-center gap-2 py-5">
              <WorldSign world={world.id} size={32} title={world.title} className="text-accent" />
              <span className="text-sm text-fg-secondary">{world.title}</span>
            </Card>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading title={t.design.buttons} />
        <Card className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button loading>Loading</Button>
            <Button disabled>Disabled</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
            <IconButton label="Пошук" variant="secondary" size="sm">
              <Search aria-hidden="true" className="size-4" strokeWidth={1.5} />
            </IconButton>
            <IconButton label="Далі" variant="ghost">
              <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
            </IconButton>
          </div>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading title={t.design.controls} />
        <div className="grid gap-3 lg:grid-cols-2">
          <Card className="flex flex-col gap-3">
            <Input placeholder="Поле вводу" aria-label="Поле вводу" />
            <Input placeholder="Помилка валідації" aria-label="Поле з помилкою" invalid defaultValue="" />
            <Input placeholder="Недоступне" aria-label="Недоступне поле" disabled />
            <Textarea placeholder="Багаторядкове поле" aria-label="Багаторядкове поле" />
            <Select defaultValue="a">
              <SelectTrigger aria-label="Вибір значення">
                <SelectValue placeholder="Обери">Перший варіант</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="a">Перший варіант</SelectItem>
                <SelectItem value="b">Другий варіант</SelectItem>
                <SelectItem value="c">Третій варіант</SelectItem>
              </SelectContent>
            </Select>
          </Card>
          <Card className="flex flex-col gap-4">
            <label className="flex items-center gap-3 text-sm text-fg">
              <Checkbox checked={checked} onCheckedChange={(value) => setChecked(value === true)} />
              Прапорець
            </label>
            <label className="flex items-center gap-3 text-sm text-fg">
              <Switch checked={switched} onCheckedChange={setSwitched} />
              Перемикач
            </label>
            <div className="flex items-center gap-3">
              <Avatar initials="МС" label="Профіль" />
              <div className="flex-1">
                <Progress value={switched ? 70 : 35} label="Прогрес" />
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
              <DialogTitle>Заголовок діалогу</DialogTitle>
              <DialogDescription>
                Пояснення в один абзац: що саме відбудеться після підтвердження.
              </DialogDescription>
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="ghost" size="sm">
                  Скасувати
                </Button>
                <Button size="sm">Підтвердити</Button>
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
              <SheetTitle>Бічна панель</SheetTitle>
              <SheetDescription>Тут може бути форма або меню.</SheetDescription>
            </SheetContent>
          </Sheet>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="sm">
                DropdownMenu
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>Меню</DropdownMenuLabel>
              <DropdownMenuItem>Перший пункт</DropdownMenuItem>
              <DropdownMenuItem>Другий пункт</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Видалити</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="sm">
                  Tooltip
                </Button>
              </TooltipTrigger>
              <TooltipContent>Підказка до дії</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              toast({ title: t.palette.savedDemo, description: t.preview.purpose, tone: "success" })
            }
          >
            Toast
          </Button>
        </Card>

        <Card className="flex flex-col gap-3">
          <Tabs defaultValue="one">
            <TabsList>
              <TabsTrigger value="one">Перша вкладка</TabsTrigger>
              <TabsTrigger value="two">Друга вкладка</TabsTrigger>
              <TabsTrigger value="three">Третя вкладка</TabsTrigger>
            </TabsList>
            <TabsContent value="one">Вміст першої вкладки.</TabsContent>
            <TabsContent value="two">Вміст другої вкладки.</TabsContent>
            <TabsContent value="three">Вміст третьої вкладки.</TabsContent>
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
          <StatCard label={t.map.modulesTotal} value="25" hint={t.preview.interfaceSprint} />
          <StatCard label={t.map.worldsTotal} value="6" hint={t.map.legend} />
          <StatCard label={t.map.plannedTotal} value="25" hint={t.preview.dataStage} />
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Картка</CardTitle>
            <CardDescription>Опис картки в один рядок.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-fg-secondary">
              Вміст картки: текст, поля, списки або показники.
            </p>
          </CardContent>
          <CardFooter>
            <Button size="sm" variant="secondary">
              Дія
            </Button>
          </CardFooter>
        </Card>
      </section>
    </div>
  );
}
