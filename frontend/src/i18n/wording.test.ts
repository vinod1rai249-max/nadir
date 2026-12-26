import { describe, expect, it } from "vitest";
import { DICTS } from "./registry";

// Nadir is a planning aid, not medical advice. These patterns must not appear in any shown text unless the
// key is allow-listed because the wording is a negation ("does not diagnose", "not a prediction").
const RISKY: Record<string, RegExp[]> = {
  en: [/\bdiagnos\w*/i, /\bcure[sd]?\b/i, /\bdos(?:e|es|age|ing)\b/i, /\bANC\b/, /\bsafe(?:r|ly|ty)?\b/i,
    /\bguarantee\w*/i, /\bprescri\w+/i, /\bpredict\w*/i, /\btreat(?:s|ed|ing|ment)?\b/i, /\bmg\b/i, /\bwill (?:get|catch|become)\b/i],
  es: [/\bdiagn\w+/i, /\bcur(?:a|ar|an)\b/i, /\bdosis\b/i, /\bd[ií]as? seguros?\b/i, /\bes seguro\b/i,
    /\bgarant\w+/i, /\brecet\w+/i, /\bpredic\w+/i, /\btrat(?:a|ar|amiento)\b/i],
};
const ALLOWED_NEGATIONS = new Set(["header.tagline", "setup.sec1", "disclaimer.text", "calendar.window_source", "chart.note"]);

export function riskyWording(lang: string, dict: Record<string, string>): string[] {
  const hits: string[] = [];
  for (const [key, text] of Object.entries(dict)) {
    if (ALLOWED_NEGATIONS.has(key)) continue;
    for (const re of RISKY[lang] ?? []) if (re.test(text)) hits.push(`${lang}:${key} matches ${re}`);
  }
  return hits;
}

describe("wording lint", () => {
  it("catches risky wording (self-test, so the lint can actually fail)", () => {
    expect(riskyWording("en", { "x.a": "Today is a safe day to go out" })).toHaveLength(1);
    expect(riskyWording("en", { "x.a": "Take this dose with food" })).toHaveLength(1);
    expect(riskyWording("en", { "x.a": "We predict your counts" })).toHaveLength(1);
    expect(riskyWording("es", { "x.a": "Hoy es un día seguro" })).toHaveLength(1);
    expect(riskyWording("en", { "disclaimer.text": "does not diagnose, treat or predict" })).toHaveLength(0);
    expect(riskyWording("es", { "regimen.other": "Otro / no estoy seguro" })).toHaveLength(0); // "not sure" is fine
  });
  it("no shown text in any language makes a diagnosis, dosing, prediction or safety claim", () => {
    for (const [lang, dict] of Object.entries(DICTS)) expect(riskyWording(lang, dict), lang).toEqual([]);
  });
  it("the disclaimer states the limits in every language", () => {
    for (const [lang, dict] of Object.entries(DICTS)) {
      expect(dict["disclaimer.text"], lang).toContain("100.4°F (38°C)");
      expect(dict["fever.call_now"].length, lang).toBeGreaterThan(10);
    }
  });
});
