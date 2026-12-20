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
