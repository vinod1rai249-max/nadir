import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { toIsoDate } from "./dates";
import { buildPlanRequest } from "./format";
import { hasCycle, useCycleStore, type CycleFields } from "./stores/cycle";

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
