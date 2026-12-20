import { beforeEach, describe, expect, it } from "vitest";
import { useCycleStore } from "./cycle";

const today = new Date(2026, 11, 26);

beforeEach(() => {
  localStorage.clear();
  useCycleStore.getState().reset();
});

describe("cycle store", () => {
  it("persists and rehydrates", async () => {
    useCycleStore.getState().setCycle({ regimenId: "ac", lastInfusion: "2026-12-20", location: "19104", firstName: "María" });
    const saved = JSON.parse(localStorage.getItem("nadir-cycle")!);
    expect(saved.state.lastInfusion).toBe("2026-12-20");
    const raw = localStorage.getItem("nadir-cycle")!;
    useCycleStore.setState({ lastInfusion: "", firstName: "" }); // also overwrites storage
    localStorage.setItem("nadir-cycle", raw); // simulate a fresh page load
    await useCycleStore.persist.rehydrate();
    expect(useCycleStore.getState().lastInfusion).toBe("2026-12-20");
    expect(useCycleStore.getState().firstName).toBe("María");
  });

  it("demo does not overwrite a real cycle", () => {
    const s = useCycleStore.getState();
    s.setCycle({ regimenId: "paclitaxel", lastInfusion: "2026-12-10", location: "Boston" });
    useCycleStore.getState().loadDemo("maria", today);
    expect(useCycleStore.getState().demo).toBe("maria");
    expect(useCycleStore.getState().regimenId).toBe("ac");
    useCycleStore.getState().exitDemo();
    const after = useCycleStore.getState();
    expect(after.demo).toBeNull();
    expect(after.regimenId).toBe("paclitaxel");
    expect(after.location).toBe("Boston");
  });

  it("maria demo uses rolling dates", () => {
    useCycleStore.getState().loadDemo("maria", today);
    const s = useCycleStore.getState();
    expect(s.lastInfusion).toBe("2026-12-20");
    expect(s.demoEventDate).toBe("2026-12-30");
    expect(s.units).toBe("F");
    expect(s.language).toBe("en");
    expect(s.location).toBe("19104");
  });

  it("delhi demo uses rolling dates, Hindi and Celsius", () => {
    useCycleStore.getState().loadDemo("delhi", today);
    const s = useCycleStore.getState();
    expect(s.lastInfusion).toBe("2026-12-22");
    expect(s.regimenId).toBe("docetaxel");
    expect(s.language).toBe("hi");
    expect(s.units).toBe("C");
  });

  it("exiting a demo with no saved cycle clears the cycle", () => {
    useCycleStore.getState().loadDemo("delhi", today);
    useCycleStore.getState().exitDemo();
    expect(useCycleStore.getState().lastInfusion).toBe("");
  });

  it("acknowledgement persists and reset clears the cycle but keeps it", () => {
    useCycleStore.getState().acknowledge();
    useCycleStore.getState().setCycle({ lastInfusion: "2026-12-20" });
    useCycleStore.getState().reset();
    expect(useCycleStore.getState().lastInfusion).toBe("");
    expect(useCycleStore.getState().acknowledged).toBe(true);
  });
});

describe("setup defaults", () => {
  it("while in a demo, Setup is prefilled from the saved real cycle, or blank", async () => {
    const { editableFields } = await import("./cycle");
    useCycleStore.getState().setCycle({ regimenId: "paclitaxel", lastInfusion: "2026-12-10", location: "Boston", phone: "555" });
    useCycleStore.getState().loadDemo("maria", today);
    expect(editableFields(useCycleStore.getState()).location).toBe("Boston");
    expect(editableFields(useCycleStore.getState()).phone).toBe("555");
    useCycleStore.getState().reset();
    useCycleStore.getState().loadDemo("delhi", today);
    expect(editableFields(useCycleStore.getState()).lastInfusion).toBe("");
    expect(editableFields(useCycleStore.getState()).location).toBe("");
  });
  it("outside a demo it returns the current fields", async () => {
    const { editableFields } = await import("./cycle");
    useCycleStore.getState().setCycle({ lastInfusion: "2026-12-20", location: "19104" });
    expect(editableFields(useCycleStore.getState()).location).toBe("19104");
  });
});

describe("shared view overrides", () => {
  it("applies the link's language for viewing only and never persists it", () => {
    useCycleStore.getState().setCycle({ language: "en", units: "F" });
    useCycleStore.getState().enterSharedView("hi");
    expect(useCycleStore.getState().language).toBe("hi");
    expect(JSON.parse(localStorage.getItem("nadir-cycle")!).state.language).toBe("en");
    useCycleStore.getState().setCycle({ language: "en", units: "C" }); // toggle + units while viewing
    expect(useCycleStore.getState().language).toBe("en");
    expect(JSON.parse(localStorage.getItem("nadir-cycle")!).state.units).toBe("F");
    useCycleStore.getState().exitSharedView();
    expect(useCycleStore.getState().language).toBe("en");
    expect(useCycleStore.getState().units).toBe("F");
  });
  it("entering twice keeps the first real preferences", () => {
    useCycleStore.getState().setCycle({ language: "hi", units: "C" });
    useCycleStore.getState().enterSharedView("en");
    useCycleStore.getState().enterSharedView("en");
    useCycleStore.getState().exitSharedView();
    expect(useCycleStore.getState().language).toBe("hi");
    expect(useCycleStore.getState().units).toBe("C");
  });
});

describe("corrupt persisted settings", () => {
  it("coerces an unknown language or units back to defaults on rehydrate", async () => {
    localStorage.setItem("nadir-cycle", JSON.stringify({ version: 1, state: { language: "fr", units: "K", lastInfusion: "2026-12-20" } }));
    await useCycleStore.persist.rehydrate();
    expect(useCycleStore.getState().language).toBe("en");
    expect(useCycleStore.getState().units).toBe("F");
    expect(useCycleStore.getState().lastInfusion).toBe("2026-12-20");
  });
  it("survives unparseable storage", async () => {
    localStorage.setItem("nadir-cycle", "{not json");
    await useCycleStore.persist.rehydrate();
    expect(useCycleStore.getState().language).toBe("en");
  });
});

describe("any registered language is accepted from storage", () => {
  it("keeps es and still coerces unknown values", async () => {
    localStorage.setItem("nadir-cycle", JSON.stringify({ version: 1, state: { language: "es" } }));
    await useCycleStore.persist.rehydrate();
    expect(useCycleStore.getState().language).toBe("es");
    localStorage.setItem("nadir-cycle", JSON.stringify({ version: 1, state: { language: "xx" } }));
    await useCycleStore.persist.rehydrate();
    expect(useCycleStore.getState().language).toBe("en");
  });
});
