import type { CommunityLevel } from "../types";

const FLU = new Set(["flu", "flu_a"]);

/** True when flu data is missing and the person has not set a level themselves. */
export const needsManualFlu = (community: CommunityLevel[]): boolean =>
  community.some((c) => FLU.has(c.virus) && c.level === null);

export const hasManualFlu = (community: CommunityLevel[]): boolean =>
  community.some((c) => FLU.has(c.virus) && c.set_by_user);

export const showStaleBanner = (notes: string[], community: CommunityLevel[]): boolean =>
  notes.includes("stale_data") || community.some((c) => c.stale && c.level !== null);
