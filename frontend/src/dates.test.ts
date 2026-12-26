import { describe, expect, it } from "vitest";
import { addDays, formatDay, toIsoDate } from "./dates";

describe("dates", () => {
  it("toIsoDate uses local calendar fields", () => {
    expect(toIsoDate(new Date(2026, 11, 26, 23, 59))).toBe("2026-12-26");
    expect(toIsoDate(new Date(2027, 0, 1, 0, 1))).toBe("2027-01-01");
  });
  it("addDays crosses the year boundary", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2027-01-02", -3)).toBe("2026-12-30");
  });
  it("formatDay is short and localized", () => {
    expect(formatDay("2026-12-30", "en")).toBe("Dec 30");
    expect(formatDay("2026-12-30", "hi")).toMatch(/30/);
  });
});

describe("dates in more languages", () => {
  it("formats Spanish dates with the language's locale", () => {
    expect(formatDay("2026-12-30", "es")).toMatch(/30/);
    expect(formatDay("2026-12-30", "es")).not.toBe(formatDay("2026-12-30", "en"));
  });
  it("an unknown language falls back to English formatting", () => {
    expect(formatDay("2026-12-30", "xx")).toBe("Dec 30");
  });
});

describe("dayOfMonth", () => {
  it("reads the day without time-zone shifts", async () => {
    const { dayOfMonth } = await import("./dates");
    expect(dayOfMonth("2026-12-30")).toBe(30);
    expect(dayOfMonth("2027-01-01")).toBe(1);
  });
});

describe("dd-mm-yyyy entry", () => {
  it("parses real dates and rejects impossible ones", async () => {
    const { parseDmy, isoToDmy } = await import("./dates");
    expect(parseDmy("20-12-2026")).toBe("2026-12-20");
    expect(parseDmy("5/1/2027")).toBe("2027-01-05");
    expect(parseDmy("31-02-2026")).toBeNull();
    expect(parseDmy("2026-12-20")).toBeNull();
    expect(isoToDmy("2026-12-20")).toBe("20-12-2026");
    expect(isoToDmy("")).toBe("");
  });
});
