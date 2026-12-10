import { describe, expect, it } from "vitest";

import { hourInZone, isEvening, nowWithMock, readMockNow } from "@/lib/clock";

describe("єдине джерело часу (T-137, I-06)", () => {
  it("читає mock-now із cookie", () => {
    const moment = readMockNow("ms-theme=shadow; mock-now=2026-12-07T17:30:00Z");
    expect(moment?.toISOString()).toBe("2026-12-07T17:30:00.000Z");
  });

  it("без cookie повертає null і не ламається", () => {
    expect(readMockNow("ms-theme=light")).toBeNull();
    expect(readMockNow("mock-now=не-дата")).toBeNull();
  });

  it("nowWithMock підставляє демо-час", () => {
    const real = new Date("2026-01-01T00:00:00Z");
    expect(nowWithMock("mock-now=2026-12-07T17:30:00Z", real).toISOString()).toBe("2026-12-07T17:30:00.000Z");
    expect(nowWithMock("", real).toISOString()).toBe("2026-01-01T00:00:00.000Z");
  });

  it("година рахується в поясі людини", () => {
    const moment = new Date("2026-12-07T17:30:00Z");
    expect(hourInZone(moment, "Europe/Kyiv")).toBe(19);
    expect(hourInZone(moment, "UTC")).toBe(17);
  });

  it("вечір визначається за поясом людини", () => {
    const moment = new Date("2026-12-07T17:30:00Z");
    expect(isEvening(moment, "Europe/Kyiv")).toBe(true);
    expect(isEvening(moment, "UTC")).toBe(false);
  });
});
