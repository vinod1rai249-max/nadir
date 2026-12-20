// Mirrors nadir_planner/schemas/plan.py
export type Activity = "errands" | "visits" | "travel";
export type Rating = "go" | "care" | "avoid";
export type Phase = "infusion" | "baseline" | "lower" | "nadir";
export type Virus = "covid" | "flu_a" | "rsv" | "flu";

export interface Reason { key: string; params: Record<string, string | number | boolean | null>; source_id: string }

export interface CommunityLevel {
  virus: Virus; level: number | null; label_key: string; region: string; week_end: string | null;
  source_id: string; stale: boolean; site_count: number | null; set_by_user: boolean;
}

export interface DayWeather { temp_min_c: number; temp_max_c: number; precip_mm: number; freezing: boolean; icy: boolean }

export interface Exposure { phase: number; community: number; icy: number; total: number; max: number }

export interface CycleStrip { length: number; day: number; phases: Phase[] }

export interface DayPlan {
  date: string; cycle_day: number; phase: Phase; weather: DayWeather | null;
  ratings: Record<Activity, Rating>; reasons: Reason[]; better_day: Record<Activity, string | null>;
  precautions: Record<Activity, Reason[]>;
  exposure: Exposure;
}

export interface FeedFreshness { fetched_at: string | null; from_cache: boolean; stale: boolean }

export interface PlanResponse {
  location: { name: string; admin1: string | null; country_code: string; country: string | null; lat: number; lon: number; timezone: string };
  nadir_window: { start_date: string; end_date: string; source_id: string } | null;
  community: CommunityLevel[];
  days: DayPlan[];
  cycle: CycleStrip;
  notes: string[];
  data_freshness: Record<string, FeedFreshness>;
  disclaimer: string;
}

export interface PlanRequest {
  regimen_id: string; last_infusion: string; cycle_length_days: number;
  nadir_override: { start_day: number; end_day: number } | null;
  location: string; start_date: string; gcsf: boolean; manual_flu_level: "low" | "some" | "a_lot" | null;
}

export interface RegimenInfo { id: string; label_key: string; default_cycle_length_days: number; nadir_start_day: number; nadir_end_day: number; source_id: string }
export interface SourceInfo { id: string; title: string; url: string; accessed: string; used_for: string }

export class ApiError extends Error {
  constructor(public code: string, public status: number) { super(code); }
}
