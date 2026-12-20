import { describe, expect, it } from "vitest";
import { barHeightPct, cycleSummary, nadirSpan, rangeDays, sharePercents, tileVirus, wavePath, worstRating } from "./chart";
import type { CommunityLevel, DayPlan } from "./types";

const day = (date: string, phase: DayPlan["phase"], total = 0): DayPlan => ({
  date, cycle_day: 0, phase, weather: null, reasons: [], precautions: { errands: [], visits: [], travel: [] },
  ratings: { errands: "go", visits: "go", travel: "go" }, better_day: { errands: null, visits: null, travel: null },
  exposure: { phase: total, community: 0, icy: 0, total, max: 5 },
});

describe("chart helpers", () => {
  it("worstRating takes the strictest activity", () => {
    expect(worstRating({ errands: "go", visits: "care", travel: "go" })).toBe("care");
    expect(worstRating({ errands: "go", visits: "care", travel: "avoid" })).toBe("avoid");
    expect(worstRating({ errands: "go", visits: "go", travel: "go" })).toBe("go");
  });
  it("barHeightPct scales the score and keeps a visible stub at zero", () => {
    expect(barHeightPct(5, 5)).toBe(100);
    expect(barHeightPct(0, 5)).toBe(8);
    expect(barHeightPct(2, 5)).toBe(40);
    expect(barHeightPct(9, 5)).toBe(100); // never overflows
    expect(barHeightPct(3, 0)).toBe(8); // guards a zero max
  });
  it("sharePercents split the score and always add to 100", () => {
    expect(sharePercents({ phase: 2, community: 2, icy: 1, total: 5, max: 5 })).toEqual({ phase: 40, community: 40, icy: 20 });
    expect(sharePercents({ phase: 2, community: 1, icy: 0, total: 3, max: 5 })).toEqual({ phase: 67, community: 33, icy: 0 });
    const s = sharePercents({ phase: 1, community: 1, icy: 1, total: 3, max: 5 });
    expect(s.phase + s.community + s.icy).toBe(100);
    expect(sharePercents({ phase: 0, community: 0, icy: 0, total: 0, max: 5 })).toEqual({ phase: 0, community: 0, icy: 0 });
  });
  it("nadirSpan finds the first contiguous nadir run by index", () => {
    const d = [day("a", "baseline"), day("b", "lower"), day("c", "nadir"), day("d", "nadir"), day("e", "lower")];
    expect(nadirSpan(d)).toEqual({ start: 2, end: 3 });
    expect(nadirSpan([day("a", "baseline")])).toBeNull();
    expect(nadirSpan([])).toBeNull();
  });
  it("rangeDays slices 7 or 14 days", () => {
    const d = Array.from({ length: 14 }, (_, i) => day(`2026-12-${20 + i}`, "baseline"));
    expect(rangeDays(d, "7d")).toHaveLength(7);
    expect(rangeDays(d, "14d")).toHaveLength(14);
  });
  it("wavePath builds a smooth path and survives tiny inputs", () => {
    expect(wavePath([], 100, 50)).toBe("");
    expect(wavePath([3], 100, 50)).toMatch(/^M/);
    const p = wavePath([0, 5, 2, 4], 300, 100);
    expect(p.startsWith("M")).toBe(true);
    expect((p.match(/C/g) ?? []).length).toBe(3);
    expect(p).not.toMatch(/NaN/);
  });
  it("cycleSummary gives the nadir start and end cycle days", () => {
    expect(cycleSummary(["infusion", "baseline", "lower", "nadir", "nadir", "lower"])).toEqual({ start: 3, end: 4 });
    expect(cycleSummary(["infusion", "baseline"])).toBeNull();
  });
  it("tileVirus picks the highest known level, ignoring missing data", () => {
    const c = (virus: CommunityLevel["virus"], level: number | null): CommunityLevel => ({
      virus, level, label_key: `level.${level}`, region: "PA", week_end: "2026-12-12", source_id: "s", stale: false, site_count: 3, set_by_user: false,
    });
    expect(tileVirus([c("covid", 1), c("flu_a", 3), c("rsv", null)])?.virus).toBe("flu_a");
    expect(tileVirus([c("covid", null)])).toBeNull();
    expect(tileVirus([])).toBeNull();
  });
});
