import { describe, expect, it } from "vitest";
import type { CommunityLevel } from "../types";
import { needsManualFlu, showStaleBanner } from "./states";

const lvl = (virus: CommunityLevel["virus"], level: number | null, set_by_user = false): CommunityLevel => ({
  virus, level, label_key: "x", region: "r", week_end: null, source_id: "s", stale: false, site_count: null, set_by_user,
});

describe("view states", () => {
  it("asks for a manual flu level only when flu data is missing and not already set", () => {
    expect(needsManualFlu([lvl("flu_a", null), lvl("covid", 1)])).toBe(true);
    expect(needsManualFlu([lvl("flu", null)])).toBe(true);
    expect(needsManualFlu([lvl("flu_a", 2)])).toBe(false);
    expect(needsManualFlu([lvl("flu_a", 3, true)])).toBe(false);
    expect(needsManualFlu([lvl("covid", null), lvl("rsv", null)])).toBe(false);
  });
  it("shows the stale banner for stale_data note or any stale chip", () => {
    expect(showStaleBanner(["stale_data"], [lvl("flu", 1)])).toBe(true);
    expect(showStaleBanner([], [{ ...lvl("flu", 1), stale: true }])).toBe(true);
    expect(showStaleBanner(["gcsf_note"], [lvl("flu", 1)])).toBe(false);
  });
});
