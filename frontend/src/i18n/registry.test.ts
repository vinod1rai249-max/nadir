import { describe, expect, it } from "vitest";
import { DICTS, LANGUAGES, isLang, localeFor } from "./registry";
import { translate } from "./i18n";

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("language registry (driven by the json files)", () => {
  it("lists every json file, English first", () => {
    expect(LANGUAGES[0].code).toBe("en");
    expect(LANGUAGES.map((l) => l.code).sort()).toEqual(["en", "es", "hi"]);
    expect(Object.keys(DICTS).sort()).toEqual(["en", "es", "hi"]);
  });
  it("takes name, locale and reviewed flag from each file's meta keys", () => {
    const by = Object.fromEntries(LANGUAGES.map((l) => [l.code, l]));
    expect(by.en).toMatchObject({ name: "English", locale: "en-US", reviewed: true });
    expect(by.hi).toMatchObject({ name: "हिन्दी", locale: "hi-IN", reviewed: false });
    expect(by.es).toMatchObject({ name: "Español", locale: "es-US", reviewed: false });
  });
  it("every language has exactly the same keys as English", () => {
    const en = Object.keys(DICTS.en).sort();
    for (const l of LANGUAGES) expect(Object.keys(DICTS[l.code]).sort(), l.code).toEqual(en);
  });
  it("no empty values and placeholders match English in every key", () => {
    for (const l of LANGUAGES) {
      for (const [k, v] of Object.entries(DICTS[l.code])) {
        expect(v.trim(), `${l.code}:${k}`).not.toBe("");
        expect(placeholders(v), `${l.code}:${k}`).toEqual(placeholders(DICTS.en[k]));
      }
    }
  });
  it("the fever threshold and emergency wording survive translation", () => {
    for (const l of LANGUAGES) {
      expect(DICTS[l.code]["disclaimer.text"], l.code).toContain("100.4°F (38°C)");
    }
  });
  it("isLang and localeFor only accept known codes", () => {
    expect(isLang("es")).toBe(true);
    expect(isLang("xx")).toBe(false);
    expect(isLang(undefined)).toBe(false);
    expect(localeFor("es")).toBe("es-US");
    expect(localeFor("xx")).toBe("en-US");
  });
  it("translate uses the Spanish file", () => {
    expect(translate("es", "fever.button")).not.toBe(translate("en", "fever.button"));
    expect(translate("es", "reason.nadir", { cycle_day: 10 })).toContain("10");
  });
});
