import type { Activity, CommunityLevel, DayPlan, Exposure, Phase, Rating } from "./types";

const RANK: Record<Rating, number> = { go: 0, care: 1, avoid: 2 };

/** The icon on a chart bar shows the strictest of the three activities. */
export function worstRating(r: Record<Activity, Rating>): Rating {
  return (Object.values(r) as Rating[]).reduce((a, b) => (RANK[b] > RANK[a] ? b : a), "go" as Rating);
}

/** Bar height as a percentage of the plot; a small stub stays visible at zero. */
export function barHeightPct(total: number, max: number): number {
  if (max <= 0) return 8;
  return Math.max(8, Math.min(100, Math.round((total / max) * 100)));
}

/** Each factor's share of a day's score, rounded so the three always add up to 100. */
export function sharePercents(e: Exposure): { phase: number; community: number; icy: number } {
  if (e.total <= 0) return { phase: 0, community: 0, icy: 0 };
  const parts = [e.phase, e.community, e.icy].map((v) => (v / e.total) * 100);
  const floors = parts.map(Math.floor);
  let left = 100 - floors.reduce((a, b) => a + b, 0);
  const order = parts.map((p, i) => ({ i, rem: p - Math.floor(p) })).sort((a, b) => b.rem - a.rem || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    floors[i] += 1;
    left -= 1;
  }
  return { phase: floors[0], community: floors[1], icy: floors[2] };
}

/** Index range of the first contiguous nadir run, for shading. */
export function nadirSpan(days: DayPlan[]): { start: number; end: number } | null {
  const start = days.findIndex((d) => d.phase === "nadir");
  if (start < 0) return null;
  let end = start;
  while (end + 1 < days.length && days[end + 1].phase === "nadir") end += 1;
  return { start, end };
}

export const rangeDays = (days: DayPlan[], range: "7d" | "14d"): DayPlan[] => days.slice(0, range === "7d" ? 7 : 14);

/** Smooth SVG path through bar tops (Catmull-Rom converted to cubic Béziers), x at column centres. */
export function wavePath(values: number[], width: number, height: number, max = 5): string {
  const n = values.length;
  if (n === 0) return "";
  const pts = values.map((v, i) => ({
    x: ((i + 0.5) * width) / n,
    y: height - (Math.max(0, Math.min(v, max)) / Math.max(max, 1)) * height,
  }));
  const f = (v: number) => Math.round(v * 10) / 10;
  let d = `M ${f(pts[0].x)} ${f(pts[0].y)}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, n - 1)];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    const clamp = (y: number) => Math.max(0, Math.min(height, y));
    d += ` C ${f(c1.x)} ${f(clamp(c1.y))} ${f(c2.x)} ${f(clamp(c2.y))} ${f(p2.x)} ${f(p2.y)}`;
  }
  return d;
}

/** First and last cycle day of the typical nadir window, from the whole-cycle phase strip. */
export function cycleSummary(phases: Phase[]): { start: number; end: number } | null {
  const start = phases.indexOf("nadir");
  if (start < 0) return null;
  let end = start;
  while (end + 1 < phases.length && phases[end + 1] === "nadir") end += 1;
  return { start, end };
}

/** The local virus with the highest known level, for the stat tile. */
export function tileVirus(community: CommunityLevel[]): CommunityLevel | null {
  const known = community.filter((c) => c.level !== null);
  if (known.length === 0) return null;
  return known.reduce((a, b) => ((b.level as number) > (a.level as number) ? b : a));
}
