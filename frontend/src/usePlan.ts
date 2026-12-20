import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { toIsoDate } from "./dates";
import { buildPlanRequest } from "./format";
import { hasCycle, useCycleStore } from "./stores/cycle";

export function usePlan() {
  const s = useCycleStore();
  const today = toIsoDate(new Date());
  const fields = {
    regimenId: s.regimenId, lastInfusion: s.lastInfusion, cycleLength: s.cycleLength, overrideStart: s.overrideStart,
    overrideEnd: s.overrideEnd, location: s.location, gcsf: s.gcsf, manualFluLevel: s.manualFluLevel,
  };
  return useQuery({
    queryKey: ["plan", fields, today],
    queryFn: () => api.plan(buildPlanRequest(fields, today)),
    enabled: hasCycle(s),
    staleTime: 5 * 60_000,
  });
}
