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
