import { describe, expect, it } from "vitest";
import en from "./en.json";
import hi from "./hi.json";
import { translate } from "./i18n";

describe("i18n", () => {
  it("en and hi have the same keys", () => {
    expect(Object.keys(hi).sort()).toEqual(Object.keys(en).sort());
  });
  it("no empty values", () => {
    for (const d of [en, hi]) for (const [k, v] of Object.entries(d)) expect(v.trim(), k).not.toBe("");
  });
  it("interpolates params in both languages", () => {
    expect(translate("en", "reason.nadir", { cycle_day: 10 })).toContain("10");
    expect(translate("hi", "reason.nadir", { cycle_day: 10 })).toContain("10");
  });
  it("missing key returns the key", () => {
    expect(translate("en", "does.not.exist")).toBe("does.not.exist");
  });
  it("hi falls back to en when a key is missing in hi at runtime", () => {
    expect(translate("hi", "welcome.title", {}, { en: { "welcome.title": "EN" }, hi: {} })).toBe("EN");
  });
  it("leaves unknown placeholders intact", () => {
    expect(translate("en", "x", { a: 1 }, { en: { x: "{a} and {b}" }, hi: {} })).toBe("1 and {b}");
  });
});

describe("i18n robustness", () => {
  it("an unknown language falls back to English instead of throwing", () => {
    expect(translate("fr" as never, "welcome.title")).toBe(en["welcome.title"]);
  });
});
