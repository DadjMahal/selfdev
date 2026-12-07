import { afterEach, describe, expect, it, vi } from "vitest";

async function loadConfig(realModules: string | undefined, apiBase?: string) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_REAL_MODULES", realModules ?? "");
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", apiBase ?? "/api/v1");
  return import("./config");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("шов «мок ↔ бекенд»", () => {
  it("без налаштувань усі модулі працюють на мок-API", async () => {
    const config = await loadConfig("");
    expect(config.baseUrl("journal")).toBe("/mock-api/v1");
    expect(config.baseUrl("today")).toBe("/mock-api/v1");
    expect(config.isReal("journal")).toBe(false);
  });

  it("NEXT_PUBLIC_REAL_MODULES=journal переводить лише журнал на /api/v1", async () => {
    const config = await loadConfig("journal");
    expect(config.baseUrl("journal")).toBe("/api/v1");
    expect(config.baseUrl("me")).toBe("/mock-api/v1");
    expect(config.baseUrl("growth")).toBe("/mock-api/v1");
    expect(config.baseUrl("today")).toBe("/mock-api/v1");
  });

  it("кілька модулів через кому та власний базовий URL", async () => {
    const config = await loadConfig("journal, growth", "https://api.example.test/v1");
    expect(config.baseUrl("journal")).toBe("https://api.example.test/v1");
    expect(config.baseUrl("growth")).toBe("https://api.example.test/v1");
    expect(config.baseUrl("me")).toBe("/mock-api/v1");
  });

  it("* переводить усі модулі на бекенд", async () => {
    const config = await loadConfig("*");
    expect(config.baseUrl("me")).toBe("/api/v1");
    expect(config.baseUrl("today")).toBe("/api/v1");
  });
});
