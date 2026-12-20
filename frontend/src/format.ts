import { formatDay, type Lang } from "./dates";
import type { CycleFields, Units } from "./stores/cycle";
import type { PlanRequest, Reason } from "./types";

type T = (key: string, params?: Record<string, string | number>) => string;

export const unitsForCountry = (cc: string): Units => (cc === "US" ? "F" : "C");

export function formatTemp(c: number, units: Units): string {
  return units === "F" ? `${Math.round((c * 9) / 5 + 32)}°F` : `${Math.round(c)}°C`;
}

export const feverThreshold = (units: Units): string => (units === "F" ? "100.4°F (38°C)" : "38°C (100.4°F)");

export function buildPlanRequest(c: CycleFields, today: string): PlanRequest {
  const hasOverride = c.overrideStart !== null && c.overrideEnd !== null;
  return {
    regimen_id: c.regimenId,
    last_infusion: c.lastInfusion,
    cycle_length_days: c.cycleLength,
    nadir_override: hasOverride ? { start_day: c.overrideStart!, end_day: c.overrideEnd! } : null,
    location: c.location.trim(),
    start_date: today,
    gcsf: c.gcsf,
    manual_flu_level: c.manualFluLevel,
  };
}

export function renderReason(r: Reason, t: T, lang: Lang, units: Units): { text: string; sourceId: string } {
  const p = r.params;
  if (r.key === "reason.community") {
    const common = { virus_name: t(`virus.${p.virus}`), level_label: t(String(p.label_key)) };
    if (p.set_by_user) return { text: t("reason.community_set_by_you", common), sourceId: r.source_id };
    const week_end = p.week_end ? formatDay(String(p.week_end), lang) : "";
    return { text: t(r.key, { ...common, region: String(p.region), week_end }), sourceId: r.source_id };
  }
  if (r.key === "reason.icy") {
    return { text: t(r.key, { temp: formatTemp(Number(p.temp_min_c), units) }), sourceId: r.source_id };
  }
  const params: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(p)) if (v !== null && typeof v !== "boolean") params[k] = v;
  return { text: t(r.key, params), sourceId: r.source_id };
}

const UPDATE_CYCLE = new Set(["invalid_input", "start_date_out_of_range", "unknown_regimen"]);

/** i18n key for an API error code; only genuine network/server failures claim "no connection". */
export function errorKeyFor(code: string, hasPlan = true): string {
  if (code === "location_not_found") return "setup.err_location";
  if (code === "location_service_unavailable") return "state.err_geo_unavailable";
  if (code === "regimen_window_exceeds_cycle") return "state.err_window";
  if (UPDATE_CYCLE.has(code)) return "state.err_update_cycle";
  return hasPlan ? "state.offline" : "state.err_offline_nodata";
}

export const isRetryable = (code: string): boolean =>
  !["location_not_found", "regimen_window_exceeds_cycle", ...UPDATE_CYCLE].includes(code);

/** Caregivers have no setup screen, so errors say the link is old or the plan could not load. */
export function caregiverErrorKey(code: string): string {
  return ["network", "http_error", "location_service_unavailable"].includes(code) ? "share.err_offline" : "share.err_stale";
}

/** Never earlier than the infusion date, so a caregiver whose clock is a day behind still gets a valid plan. */
export const caregiverStartDate = (today: string, lastInfusion: string): string => (today >= lastInfusion ? today : lastInfusion);
