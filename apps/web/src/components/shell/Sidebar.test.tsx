import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type * as React from "react";
import { createRegistry, type Module, type RegistrySource, type World } from "@/lib/registry";
import { RegistryProvider } from "@/lib/registry-context";

vi.mock("@/lib/inbox/api", () => ({
  useInbox: () => ({ data: { meta: { total: 2 } } }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/today",
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const worlds: World[] = [
  { id: "self", title_uk: "Я", subtitle_uk: "Внутрішній світ", order: 1 },
  { id: "knowledge", title_uk: "Знання", subtitle_uk: "Те, що я вивчаю", order: 2 },
];

function module(
  id: string,
  route: string,
  title: string,
  world = "self",
): Module {
  return {
    id,
    world,
    route,
    title_uk: title,
    tz_sections: [],
    ui_sprint: "F1",
    backend_stage: "B1",
    purpose_uk: "Призначення",
    features_uk: [],
    ai_agents: [],
    beyond_tz: false,
    ring: "core",
  };
}

/**
 * Модуль «Працює» визначає `src/lib/implemented.ts`, а не реєстр, тому в тесті
 * беремо модулі з того переліку (D-048: у меню лише те, що має власну сторінку).
 */
const source: RegistrySource = {
  worlds,
  modules: [
    module("today", "/today", "Сьогодні"),
    module("inbox", "/inbox", "Вхідні"),
    module("journal", "/journal", "Щоденник"),
    module("atlas", "/knowledge/atlas", "Атлас", "knowledge"),
  ],
  ui_sprints: { F1: "Світ «Я»" },
  backend_stages: { B1: "«Я»: щоденник" },
};

async function renderSidebar(registry: ReturnType<typeof createRegistry>) {
  const { Sidebar } = await import("@/components/shell/Sidebar");
  render(
    <RegistryProvider value={registry}>
      <Sidebar />
    </RegistryProvider>,
  );
}

describe("бічна панель", () => {
  it("у меню лише модулі, позначені «Працює» на карті світів", async () => {
    await renderSidebar(createRegistry(source));

    expect(screen.getByRole("link", { name: /Сьогодні/ })).toHaveAttribute("href", "/today");
    expect(screen.getByRole("link", { name: /Вхідні/ })).toHaveAttribute("href", "/inbox");
    // Число нерозібраних приходить із «Вхідних» (T-324).
    expect(screen.getByRole("link", { name: /Вхідні/ })).toHaveTextContent("2");
    expect(screen.getByRole("link", { name: /Щоденник/ })).toHaveAttribute("href", "/journal");
    // Атлас не має власної сторінки: він живе на карті світів і в палітрі команд.
    expect(screen.queryByRole("link", { name: /Атлас/ })).toBeNull();
  });

  it("позначає активний пункт за поточним маршрутом", async () => {
    await renderSidebar(createRegistry(source));

    expect(screen.getByRole("link", { name: /Сьогодні/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: /Щоденник/ })).not.toHaveAttribute("aria-current");
  });
});

describe("нижній блок панелі", () => {
  it("веде на «Поступ», «Карту світів» і «Що нового»", async () => {
    await renderSidebar(createRegistry(source));

    expect(screen.getByRole("link", { name: /Поступ/ })).toHaveAttribute("href", "/progress");
    expect(screen.getByRole("link", { name: /Карта світів/ })).toHaveAttribute("href", "/map");
    expect(screen.getByRole("link", { name: /Що нового/ })).toHaveAttribute("href", "/changes");
  });

  it("лічить модулі для «Карти світів» із реєстру", async () => {
    await renderSidebar(createRegistry(source));

    const mapLink = screen.getByRole("link", { name: /Карта світів/ });
    expect(mapLink).toHaveTextContent(String(source.modules.length));
  });
});
