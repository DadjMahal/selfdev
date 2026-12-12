import { describe, expect, it } from "vitest";
import {
  addDays,
  daysBetween,
  endOfMonth,
  endOfWeek,
  formatDayMonth,
  formatRange,
  isWithin,
  startOfMonth,
  startOfWeek,
  todayInZone,
  weekday,
} from "@/lib/dates";

describe("todayInZone", () => {
  it("рахує день у поясі Києва, а не UTC", () => {
    expect(todayInZone(new Date("2026-12-07T21:30:00Z"), "Europe/Kyiv")).toBe("2026-12-07");
    expect(todayInZone(new Date("2026-12-07T22:30:00Z"), "Europe/Kyiv")).toBe("2026-12-08");
    expect(todayInZone(new Date("2026-12-07T22:30:00Z"), "UTC")).toBe("2026-12-07");
  });
});

describe("addDays і daysBetween", () => {
  it("переходить через межу місяця й року", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
  });

  it("рахує різницю в днях", () => {
    expect(daysBetween("2026-12-01", "2026-12-07")).toBe(6);
    expect(daysBetween("2026-12-07", "2026-12-01")).toBe(-6);
    expect(daysBetween("2026-12-07", "2026-12-07")).toBe(0);
  });
});

describe("тиждень", () => {
  it("тиждень понеділок–неділя", () => {
    expect(weekday("2026-12-07")).toBe(1);
    expect(weekday("2026-12-13")).toBe(7);
    expect(startOfWeek("2026-12-10")).toBe("2026-12-07");
    expect(endOfWeek("2026-12-10")).toBe("2026-12-13");
    expect(startOfWeek("2026-12-13")).toBe("2026-12-07");
  });

  it("місяць починається першого й закінчується останнім числом", () => {
    expect(startOfMonth("2026-12-17")).toBe("2026-12-01");
    expect(endOfMonth("2026-12-17")).toBe("2026-12-31");
    expect(endOfMonth("2028-02-10")).toBe("2028-02-29");
    expect(endOfMonth("2026-11-30")).toBe("2026-11-30");
  });
});

describe("підписи", () => {
  it("період у межах місяця і через місяці", () => {
    expect(formatDayMonth("2026-12-07")).toBe("7 грудня");
    expect(formatRange("2026-12-07", "2026-12-13")).toBe("7 – 13 грудня");
    expect(formatRange("2026-12-28", "2027-01-03")).toBe("28 грудня – 3 січня");
  });

  it("isWithin включний з обох боків", () => {
    expect(isWithin("2026-12-07", "2026-12-07", "2026-12-13")).toBe(true);
    expect(isWithin("2026-12-13", "2026-12-07", "2026-12-13")).toBe(true);
    expect(isWithin("2026-12-14", "2026-12-07", "2026-12-13")).toBe(false);
  });
});
