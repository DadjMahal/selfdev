import { describe, expect, it } from "vitest";

import { initialSaveState, saveReducer, shouldPersist } from "@/features/journal/lib/autosave";

describe("стани автозбереження (T-114)", () => {
  it("зміна тексту робить стан брудним", () => {
    const next = saveReducer(initialSaveState, { type: "edit" });
    expect(next.dirty).toBe(true);
    expect(next.status).toBe("idle");
  });

  it("успіх знімає бруд і запамʼятовує час", () => {
    const next = saveReducer({ status: "saving", savedAt: null, dirty: true }, { type: "save-ok", at: "21:04" });
    expect(next).toEqual({ status: "saved", savedAt: "21:04", dirty: false });
  });

  it("помилка лишає текст брудним для повтору", () => {
    const next = saveReducer({ status: "saving", savedAt: null, dirty: true }, { type: "save-fail" });
    expect(next.status).toBe("error");
    expect(next.dirty).toBe(true);
  });

  it("порожній новий запис не створюється", () => {
    expect(shouldPersist(null, "   ")).toBe(false);
    expect(shouldPersist(null, "перше речення")).toBe(true);
    expect(shouldPersist("id", "")).toBe(true);
  });
});
