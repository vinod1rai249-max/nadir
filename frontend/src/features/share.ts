import { z } from "zod";
import type { CycleFields } from "../stores/cycle";
import type { Lang } from "../dates";
import { isLang } from "../i18n/registry";

export const MAX_FRAGMENT = 2000;

const schema = z.object({
  regimenId: z.string().min(1).max(40),
  lastInfusion: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  cycleLength: z.number().int().min(7).max(42),
  overrideStart: z.number().int().min(1).nullable(),
  overrideEnd: z.number().int().min(1).nullable(),
  location: z.string().trim().min(1).max(100),
  gcsf: z.boolean(),
  manualFluLevel: z.enum(["low", "some", "a_lot"]).nullable(),
  firstName: z.string().max(40),
  language: z.string().refine(isLang),
  updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
}).strict();

export type ShareCycle = z.infer<typeof schema>;

const b64urlEncode = (s: string): string => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const b64urlDecode = (s: string): string => {
  const pad = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(pad + "=".repeat((4 - (pad.length % 4)) % 4));
  return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

/** Only whitelisted fields are encoded, so a phone number can never leak into a link. */
export function encodeShare(c: ShareCycle): string {
  const { regimenId, lastInfusion, cycleLength, overrideStart, overrideEnd, location, gcsf, manualFluLevel, firstName, language, updated } = c;
  return b64urlEncode(JSON.stringify({ regimenId, lastInfusion, cycleLength, overrideStart, overrideEnd, location, gcsf, manualFluLevel, firstName, language, updated }));
}

export function decodeShare(fragment: string): ShareCycle | null {
  if (fragment.length > MAX_FRAGMENT) return null;
  const token = fragment.replace(/^#/, "").replace(/^d=/, "");
  if (!token || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(b64urlDecode(token)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export const toShareCycle = (c: CycleFields & { firstName: string; language: Lang }, updated: string): ShareCycle => ({
  regimenId: c.regimenId, lastInfusion: c.lastInfusion, cycleLength: c.cycleLength, overrideStart: c.overrideStart,
  overrideEnd: c.overrideEnd, location: c.location, gcsf: c.gcsf, manualFluLevel: c.manualFluLevel,
  firstName: c.firstName, language: c.language, updated,
});

export const shareUrl = (c: ShareCycle): string => `${window.location.origin}/app/shared#d=${encodeShare(c)}`;
