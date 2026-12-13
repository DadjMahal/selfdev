"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChartLine, Inbox as InboxIcon, Map as MapIcon, Sparkles, Sprout, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/useT";
import { useRegistry } from "@/lib/registry-context";
import { IMPLEMENTED_MODULE_IDS } from "@/lib/implemented";
import { useInbox } from "@/lib/inbox/api";

/**
 * Бічна панель на шарі ліда (`ms-side`). У меню лише те, що позначене «Працює» на карті
 * світів (D-048); решта модулів живе на карті та в палітрі команд.
 */
export function Sidebar() {
  const t = useT();
  const pathname = usePathname();
  const registry = useRegistry();
  const activeModule = registry.moduleForPath(pathname);
  const working = registry.modules.filter((entry) => IMPLEMENTED_MODULE_IDS.includes(entry.id));
  const openInbox = useInbox({ status: "open" }).data?.meta.total ?? 0;

  /* Порядок меню задає людина, а не реєстр (T-324): Сьогодні, Вхідні, Щоденник, Розвиток. */
  const ORDER = ["today", "inbox", "journal", "growth"];
  const ICONS: Record<string, typeof Sun> = { today: Sun, inbox: InboxIcon, journal: BookOpen, growth: Sprout };
  const menu = [...working].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

  return (
    <aside aria-label={t.shell.sidebarLabel} className="ms-side">
      <Link href="/today" className="ms-brand" aria-label={t.common.appName}>
        <span className="ms-brand-mark" aria-hidden="true" />
        {t.common.appName}
      </Link>

      <nav aria-label={t.shell.worldsLabel} className="ms-nav">
        {menu.map((module) => {
          const active = activeModule?.id === module.id;
          const Icon = ICONS[module.id] ?? BookOpen;
          return (
            <Link
              key={module.id}
              href={module.route}
              aria-current={active ? "page" : undefined}
              className="ms-nav-item"
            >
              <Icon aria-hidden="true" strokeWidth={1.5} />
              <span>{module.title_uk}</span>
              {module.id === "inbox" && openInbox > 0 ? (
                <span className="ms-nav-count ms-nav-count--hot">{openInbox}</span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="ms-side-foot">
        <p className="ms-eyebrow ms-nav-label">{t.shell.overviewLabel}</p>
        <Link
          href="/progress"
          aria-current={pathname === "/progress" ? "page" : undefined}
          className="ms-nav-item"
        >
          <ChartLine aria-hidden="true" strokeWidth={1.5} />
          <span>{t.shell.navProgress}</span>
        </Link>
        <Link
          href="/map"
          aria-current={pathname === "/map" ? "page" : undefined}
          className={cn("ms-nav-item")}
        >
          <MapIcon aria-hidden="true" strokeWidth={1.5} />
          <span>{t.shell.navMap}</span>
          <span className="ms-nav-count">{registry.modules.length}</span>
        </Link>
        <Link
          href="/changes"
          aria-current={pathname === "/changes" ? "page" : undefined}
          className="ms-nav-item"
        >
          <Sparkles aria-hidden="true" strokeWidth={1.5} />
          <span>{t.changes.title}</span>
        </Link>
      </div>
    </aside>
  );
}
