import { describe, expect, it, vi } from "vitest";
import { keepsUserText, runOptimistic } from "@/lib/api/optimistic";

describe("оптимістичні зміни (T-110)", () => {
  it("застосовує зміну одразу і лишає її при успіху", async () => {
    const apply = vi.fn();
    const rollback = vi.fn();
    const result = await runOptimistic({
      apply,
      commit: async () => "ok",
      rollback,
    });
    expect(apply).toHaveBeenCalledOnce();
    expect(rollback).not.toHaveBeenCalled();
    expect(result.ok).toBe(true);
    expect(result.value).toBe("ok");
  });

  it("відкочує зміну, коли сервер відмовив", async () => {
    const rollback = vi.fn();
    const result = await runOptimistic({
      apply: () => undefined,
      commit: async () => {
        throw new Error("500");
      },
      rollback,
    });
    expect(rollback).toHaveBeenCalledOnce();
    expect(result.ok).toBe(false);
    expect(result.error).toBeInstanceOf(Error);
  });

  it("текст людини не вважається втраченим", () => {
    expect(keepsUserText("", "Нова думка")).toBe(true);
    expect(keepsUserText("Нова думка", "Нова думка і ще")).toBe(true);
    expect(keepsUserText("Нова думка", "   ")).toBe(false);
  });
});
