import { create } from "zustand";
import { persist } from "zustand/middleware";
import { addDays, toIsoDate, type Lang } from "../dates";
import { DEFAULT_LANG, isLang } from "../i18n/registry";

export type Units = "F" | "C";
export type DemoKind = "maria" | "delhi";

export interface CycleFields {
  regimenId: string;
  lastInfusion: string; // YYYY-MM-DD, "" = no cycle yet
  cycleLength: number;
  overrideStart: number | null;
  overrideEnd: number | null;
  location: string;
  gcsf: boolean;
  manualFluLevel: "low" | "some" | "a_lot" | null;
}

interface Extras {
  firstName: string;
  phone: string;
  language: Lang;
  units: Units;
  acknowledged: boolean;
  demo: DemoKind | null;
  demoEventDate: string | null;
  saved: (CycleFields & { firstName: string; phone: string; language: Lang; units: Units }) | null;
  /** Real preferences while a shared link temporarily overrides language/units; never persisted. */
  real: { language: Lang; units: Units } | null;
}

export type CycleState = CycleFields & Extras;

interface Actions {
  setCycle: (p: Partial<CycleState>) => void;
  acknowledge: () => void;
  reset: () => void;
  loadDemo: (kind: DemoKind, today: Date) => void;
  exitDemo: () => void;
  enterSharedView: (language: Lang) => void;
  exitSharedView: () => void;
}

const emptyCycle: CycleFields = {
  regimenId: "other", lastInfusion: "", cycleLength: 21, overrideStart: null, overrideEnd: null,
  location: "", gcsf: false, manualFluLevel: null,
};
const initial: CycleState = {
  ...emptyCycle, firstName: "", phone: "", language: "en", units: "F",
  acknowledged: false, demo: null, demoEventDate: null, saved: null, real: null,
};

const snapshot = (s: CycleState): NonNullable<CycleState["saved"]> => ({
  regimenId: s.regimenId, lastInfusion: s.lastInfusion, cycleLength: s.cycleLength,
  overrideStart: s.overrideStart, overrideEnd: s.overrideEnd, location: s.location, gcsf: s.gcsf,
  manualFluLevel: s.manualFluLevel, firstName: s.firstName, phone: s.phone, language: s.language, units: s.units,
});

export const useCycleStore = create<CycleState & Actions>()(
  persist(
    (set, get) => ({
      ...initial,
      setCycle: (p) => set(p),
      acknowledge: () => set({ acknowledged: true }),
      reset: () => set({ ...emptyCycle, firstName: "", phone: "", demo: null, demoEventDate: null, saved: null }),
      loadDemo: (kind, today) => {
        const s = get();
        const t = toIsoDate(today);
        const saved = s.demo === null && s.lastInfusion !== "" ? snapshot(s) : s.saved;
        const common = { demo: kind, saved, overrideStart: null, overrideEnd: null, gcsf: false, manualFluLevel: null, phone: "", cycleLength: 21 };
        if (kind === "maria") {
          set({ ...common, regimenId: "ac", lastInfusion: addDays(t, -6), location: "19104", firstName: "Maria",
            language: "en", units: "F", demoEventDate: addDays(t, 4) });
        } else {
          set({ ...common, regimenId: "docetaxel", lastInfusion: addDays(t, -4), location: "Delhi", firstName: "",
            language: "hi", units: "C", demoEventDate: null });
        }
      },
      exitDemo: () => {
        const s = get();
        if (s.saved) set({ ...s.saved, demo: null, demoEventDate: null, saved: null });
        else set({ ...emptyCycle, firstName: "", phone: "", demo: null, demoEventDate: null, saved: null });
      },
      enterSharedView: (language) => {
        const s = get();
        set({ real: s.real ?? { language: s.language, units: s.units }, language });
      },
      exitSharedView: () => {
        const s = get();
        if (s.real) set({ language: s.real.language, units: s.real.units, real: null });
      },
    }),
    {
      name: "nadir-cycle",
      version: 1,
      // never trust stored values: a corrupt or hand-edited setting must not break rendering
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<CycleState>;
        return {
          ...current, ...p,
          language: isLang(p.language) ? p.language : DEFAULT_LANG,
          units: p.units === "C" ? "C" : "F",
          real: null,
        };
      },
      partialize: (s) => {
        const { real, ...rest } = s;
        return real ? { ...rest, language: real.language, units: real.units } : rest;
      },
    },
  ),
);

export const hasCycle = (s: CycleState) => s.lastInfusion !== "";

export type EditableFields = CycleFields & { firstName: string; phone: string };

/** What Setup should prefill: during a demo never show demo data as if it were the person's own. */
export function editableFields(s: CycleState): EditableFields {
  if (s.demo === null) return s;
  const base = s.saved ?? { ...emptyCycle, firstName: "", phone: "" };
  return base;
}
