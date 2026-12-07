import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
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
