import { describe, expect, it } from "vitest";
import { decodeShare, encodeShare, type ShareCycle } from "./share";

const base: ShareCycle = {
  regimenId: "ac", lastInfusion: "2026-12-20", cycleLength: 21, overrideStart: null, overrideEnd: null,
  location: "19104", gcsf: false, manualFluLevel: null, firstName: "Maria", language: "en", updated: "2026-12-26",
};

describe("share link", () => {
  it("round-trips", () => {
    expect(decodeShare(encodeShare(base))).toEqual(base);
    expect(decodeShare("#d=" + encodeShare(base))).toEqual(base);
    expect(decodeShare("d=" + encodeShare(base))).toEqual(base);
  });
  it("never encodes a phone number even if one is smuggled in", () => {
    const token = encodeShare({ ...base, phone: "+1 555 0100" } as ShareCycle);
    expect(atob(token.replace(/-/g, "+").replace(/_/g, "/"))).not.toContain("555");
    expect(JSON.stringify(decodeShare(token))).not.toContain("phone");
  });
  it("is url-safe", () => {
    expect(encodeShare({ ...base, firstName: "Zoë ??>>" })).toMatch(/^[A-Za-z0-9_-]+$/);
  });
  it("bad base64 returns null", () => {
    expect(decodeShare("#d=@@@not-base64@@@")).toBeNull();
    expect(decodeShare("")).toBeNull();
    expect(decodeShare("#d=")).toBeNull();
  });
  it("valid base64 with wrong shape returns null", () => {
    const wrong = btoa(JSON.stringify({ hello: "world" })).replace(/=/g, "");
    expect(decodeShare("#d=" + wrong)).toBeNull();
    const badDate = encodeShare({ ...base, lastInfusion: "not-a-date" });
    expect(decodeShare(badDate)).toBeNull();
    expect(decodeShare(encodeShare({ ...base, cycleLength: 99 }))).toBeNull();
  });
  it("unicode first name round-trips", () => {
    const c = { ...base, firstName: "मारिया", language: "hi" as const };
    expect(decodeShare(encodeShare(c))).toEqual(c);
  });
  it("oversize fragment is rejected", () => {
    expect(decodeShare("#d=" + "A".repeat(5000))).toBeNull();
  });
});

describe("share link languages", () => {
  it("round-trips any registered language and rejects unknown ones", () => {
    expect(decodeShare(encodeShare({ ...base, language: "es" }))?.language).toBe("es");
    expect(decodeShare(encodeShare({ ...base, language: "xx" }))).toBeNull();
  });
});
