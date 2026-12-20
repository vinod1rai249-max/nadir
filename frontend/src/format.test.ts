import { describe, expect, it } from "vitest";
import { buildPlanRequest, feverThreshold, formatTemp, renderReason, unitsForCountry } from "./format";
import type { Reason } from "./types";

const t = (k: string, p: Record<string, string | number> = {}) => `${k}|${Object.entries(p).map(([a, b]) => `${a}=${b}`).join(",")}`;

describe("format", () => {
  it("unitsForCountry: F for US only", () => {
    expect(unitsForCountry("US")).toBe("F");
    expect(unitsForCountry("IN")).toBe("C");
  });
  it("formatTemp converts and rounds", () => {
    expect(formatTemp(-4, "C")).toBe("-4°C");
    expect(formatTemp(0, "F")).toBe("32°F");
    expect(formatTemp(-4, "F")).toBe("25°F");
  });
  it("fever threshold shows F first for US and C first elsewhere", () => {
    expect(feverThreshold("F")).toBe("100.4°F (38°C)");
    expect(feverThreshold("C")).toBe("38°C (100.4°F)");
  });
  it("buildPlanRequest maps store fields", () => {
    const r = buildPlanRequest({
      regimenId: "ac", lastInfusion: "2026-12-20", cycleLength: 21, overrideStart: null, overrideEnd: null,
      location: " 19104 ", gcsf: true, manualFluLevel: null,
    }, "2026-12-26");
    expect(r).toEqual({
      regimen_id: "ac", last_infusion: "2026-12-20", cycle_length_days: 21, nadir_override: null,
      location: "19104", start_date: "2026-12-26", gcsf: true, manual_flu_level: null,
    });
    const o = buildPlanRequest({ regimenId: "ac", lastInfusion: "2026-12-20", cycleLength: 21, overrideStart: 6, overrideEnd: 8,
      location: "x", gcsf: false, manualFluLevel: "low" }, "2026-12-26");
    expect(o.nadir_override).toEqual({ start_day: 6, end_day: 8 });
    expect(o.manual_flu_level).toBe("low");
  });
  it("renderReason composes community text with virus, level and date", () => {
    const r: Reason = { key: "reason.community", source_id: "cdc_wastewater",
      params: { virus: "flu_a", level: 3, label_key: "level.3", region: "Pennsylvania", week_end: "2026-12-12", set_by_user: false } };
    const out = renderReason(r, t, "en", "F");
    expect(out.text).toContain("virus_name=virus.flu_a");
    expect(out.text).toContain("level_label=level.3");
    expect(out.text).toContain("region=Pennsylvania");
    expect(out.text).toContain("Dec 12");
  });
  it("renderReason uses set-by-you wording for manual levels", () => {
    const r: Reason = { key: "reason.community", source_id: "user_setting",
      params: { virus: "flu", level: 3, label_key: "level.3", region: "India", week_end: null, set_by_user: true } };
    expect(renderReason(r, t, "en", "C").text.startsWith("reason.community_set_by_you")).toBe(true);
  });
  it("renderReason formats icy temperature in the user's units", () => {
    const r: Reason = { key: "reason.icy", source_id: "open_meteo", params: { temp_min_c: -4, precip_mm: 2 } };
    expect(renderReason(r, t, "en", "F").text).toContain("temp=25°F");
  });
});

import { errorKeyFor } from "./format";

describe("errorKeyFor", () => {
  it("maps API error codes to distinct messages", () => {
    expect(errorKeyFor("location_not_found")).toBe("setup.err_location");
    expect(errorKeyFor("location_service_unavailable")).toBe("state.err_geo_unavailable");
    expect(errorKeyFor("regimen_window_exceeds_cycle")).toBe("state.err_window");
    for (const c of ["invalid_input", "start_date_out_of_range", "unknown_regimen"]) expect(errorKeyFor(c)).toBe("state.err_update_cycle");
    expect(errorKeyFor("network")).toBe("state.offline");
    expect(errorKeyFor("http_error")).toBe("state.offline");
  });
});

import { caregiverErrorKey, caregiverStartDate } from "./format";

describe("caregiver helpers", () => {
  it("uses the later of today and the infusion date as start date (time zones)", () => {
    expect(caregiverStartDate("2026-12-25", "2026-12-26")).toBe("2026-12-26");
    expect(caregiverStartDate("2026-12-27", "2026-12-26")).toBe("2026-12-27");
  });
  it("maps errors to caregiver-appropriate messages", () => {
    for (const c of ["invalid_input", "start_date_out_of_range", "unknown_regimen", "regimen_window_exceeds_cycle", "location_not_found"])
      expect(caregiverErrorKey(c)).toBe("share.err_stale");
    for (const c of ["network", "http_error", "location_service_unavailable"]) expect(caregiverErrorKey(c)).toBe("share.err_offline");
  });
  it("no-data offline message does not claim a last plan is shown", () => {
    expect(errorKeyFor("network", false)).toBe("state.err_offline_nodata");
    expect(errorKeyFor("network", true)).toBe("state.offline");
  });
});
