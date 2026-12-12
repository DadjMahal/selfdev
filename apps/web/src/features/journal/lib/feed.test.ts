import { describe, expect, it } from "vitest";

import type { JournalEntry } from "@/features/journal/api";
import { groupEntriesByDay } from "@/features/journal/lib/feed";

const entry = (over: Partial<JournalEntry>): JournalEntry =>
  ({
    id: "e1",
    entry_date: "2026-12-07",
    kind: "note",
    title: "Запис",
    body: "",
    mood: null,
    tags: [],
    visibility: "private",
    ai_access: "none",
    created_at: "2026-12-07T08:00:00Z",
    updated_at: "2026-12-07T08:00:00Z",
    ...over,
  }) as JournalEntry;

describe("groupEntriesByDay без відомої дати (T-132, J-01)", () => {
  it("не кидає виняток, коли «сьогодні» ще невідоме", () => {
    const days = groupEntriesByDay([entry({})], null);
    expect(days).toHaveLength(1);
    expect(days[0]?.labelKey).toBe("date");
  });

  it("з відомою датою підписує «сьогодні» і «вчора»", () => {
    const days = groupEntriesByDay(
      [entry({ id: "a", entry_date: "2026-12-07" }), entry({ id: "b", entry_date: "2026-12-06" })],
      "2026-12-07",
    );
    expect(days.map((d) => d.labelKey)).toEqual(["today", "yesterday"]);
  });
});

describe("стрічка щоденника (T-113)", () => {
  it("групує за днями, найновіші вище", () => {
    const days = groupEntriesByDay(
      [
        entry({ id: "a", entry_date: "2026-12-07" }),
        entry({ id: "b", entry_date: "2026-12-07" }),
        entry({ id: "c", entry_date: "2026-12-05" }),
      ],
      "2026-12-07",
    );
    expect(days.map((day) => day.date)).toEqual(["2026-12-07", "2026-12-05"]);
    expect(days[0]?.entries).toHaveLength(2);
    expect(days[0]?.labelKey).toBe("today");
    expect(days[1]?.labelKey).toBe("date");
  });

  it("учора має власний підпис", () => {
    const days = groupEntriesByDay([entry({ id: "a", entry_date: "2026-12-06" })], "2026-12-07");
    expect(days[0]?.labelKey).toBe("yesterday");
  });
});
