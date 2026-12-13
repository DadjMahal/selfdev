"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChartLine, Map as MapIcon, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/useT";
import { useRegistry } from "@/lib/registry-context";
import { IMPLEMENTED_MODULE_IDS } from "@/lib/implemented";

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

  return (
    <aside aria-label={t.shell.sidebarLabel} className="ms-side">
      <Link href="/today" className="ms-brand" aria-label={t.common.appName}>
        <span className="ms-brand-mark" aria-hidden="true" />
        {t.common.appName}
      </Link>

      <nav aria-label={t.shell.worldsLabel} className="ms-nav">
        {working.map((module) => {
          const active = activeModule?.id === module.id;
          return (
            <Link
              key={module.id}
              href={module.route}
              aria-current={active ? "page" : undefined}
              className="ms-nav-item"
            >
              {active ? (
                <Sparkles aria-hidden="true" strokeWidth={1.5} />
              ) : (
                <BookOpen aria-hidden="true" strokeWidth={1.5} />
              )}
              <span>{module.title_uk}</span>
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
