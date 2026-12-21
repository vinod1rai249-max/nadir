import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { api } from "./api";
import { toIsoDate } from "./dates";
import { buildPlanRequest } from "./format";
import { hasCycle, useCycleStore, type CycleFields } from "./stores/cycle";

/** After this long without a plan, the free host is probably waking up and the person is told so. */
export const SLOW_LOAD_MS = 3000;

/** True once the flag has stayed true for ms; resets when it turns false. */
export function useAfterDelay(active: boolean, ms: number): boolean {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!active) { setLate(false); return; }
    const id = setTimeout(() => setLate(true), ms);
    return () => clearTimeout(id);
  }, [active, ms]);
  return active && late;
}

export function usePlanFor(fields: CycleFields | null, startDate?: string) {
  const today = startDate ?? toIsoDate(new Date());
  return useQuery({
    queryKey: ["plan", fields, today],
    queryFn: () => api.plan(buildPlanRequest(fields!, today)),
    enabled: fields !== null && fields.lastInfusion !== "",
    staleTime: 5 * 60_000,
  });
}

export function usePlan() {
  const s = useCycleStore();
  const fields: CycleFields | null = hasCycle(s)
    ? { regimenId: s.regimenId, lastInfusion: s.lastInfusion, cycleLength: s.cycleLength, overrideStart: s.overrideStart,
        overrideEnd: s.overrideEnd, location: s.location, gcsf: s.gcsf, manualFluLevel: s.manualFluLevel }
    : null;
  return usePlanFor(fields);
}
