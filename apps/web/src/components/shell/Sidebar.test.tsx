import { describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import * as React from "react";
import { createRegistry, type Module, type RegistrySource, type World } from "@/lib/registry";
import { RegistryProvider } from "@/lib/registry-context";

vi.mock("next/navigation", () => ({
  usePathname: () => "/new-module",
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

function module(id: string, route: string, title: string, world = "self"): Module {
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
  };
}

const source: RegistrySource = {
  worlds,
  modules: [module("today", "/today", "Сьогодні"), module("new-module", "/new-module", "Новий модуль")],
  ui_sprints: { F1: "Світ «Я»" },
  backend_stages: { B1: "«Я»: щоденник" },
};

describe("бічна панель", () => {
  it("будує пункти з реєстру: новий модуль з'являється без змін у коді", async () => {
    const { Sidebar } = await import("@/components/shell/Sidebar");
    render(
      <RegistryProvider value={createRegistry(source)}>
        <Sidebar />
      </RegistryProvider>,
    );

    expect(screen.getByRole("link", { name: /Новий модуль/ })).toHaveAttribute(
      "href",
      "/new-module",
    );
    expect(screen.getByRole("link", { name: /Сьогодні/ })).toHaveAttribute("href", "/today");
    expect(screen.getByRole("navigation", { name: "Світи" })).toBeInTheDocument();
  });

  it("позначає активний пункт за поточним маршрутом", async () => {
    const { Sidebar } = await import("@/components/shell/Sidebar");
    render(
      <RegistryProvider value={createRegistry(source)}>
        <Sidebar />
      </RegistryProvider>,
    );

    expect(screen.getByRole("link", { name: /Новий модуль/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: /Сьогодні/ })).not.toHaveAttribute("aria-current");
  });
});

describe("згортання світів (T-103)", () => {
  const extended = createRegistry({
    ...source,
    modules: [
      module("today", "/today", "Сьогодні"),
      module("journal", "/journal", "Щоденник"),
      module("atlas", "/knowledge/atlas", "Атлас", "knowledge"),
    ],
  });

  it("заголовок світу має aria-expanded і згортає список", async () => {
    window.localStorage.clear();
    const { Sidebar } = await import("@/components/shell/Sidebar");
    render(
      <RegistryProvider value={extended}>
        <Sidebar />
      </RegistryProvider>,
    );

    const header = screen.getByRole("button", { name: /^Я/ });
    expect(header).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: /Щоденник/ })).toBeInTheDocument();

    await act(async () => header.click());
    expect(screen.getByRole("button", { name: /^Я/ })).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: /Щоденник/ })).toBeNull();
  });

  it("«Розгорнути всі» показує модулі всіх світів, «Згорнути всі» ховає", async () => {
    window.localStorage.clear();
    const { Sidebar } = await import("@/components/shell/Sidebar");
    render(
      <RegistryProvider value={extended}>
        <Sidebar />
      </RegistryProvider>,
    );

    // Типово розгорнутий лише світ поточної сторінки.
    expect(screen.queryByRole("link", { name: /Атлас/ })).toBeNull();

    await act(async () => screen.getByRole("button", { name: /Розгорнути всі/ }).click());
    expect(await screen.findByRole("link", { name: /Атлас/ })).toBeInTheDocument();

    await act(async () => screen.getByRole("button", { name: /Згорнути всі/ }).click());
    expect(screen.queryByRole("link", { name: /Атлас/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /Щоденник/ })).toBeNull();
    window.localStorage.clear();
  });
});
