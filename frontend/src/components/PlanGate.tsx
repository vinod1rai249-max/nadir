import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { errorKeyFor, isRetryable, unitsForCountry } from "../format";
import { useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";
import type { PlanResponse } from "../types";
import { ApiError } from "../types";
import { SLOW_LOAD_MS, useAfterDelay, usePlan } from "../usePlan";
import { Button, Card, Spinner } from "./ui";

/** Loads the plan once for a screen: spinner, a code-specific error card, or the plan (with a banner on refetch errors). */
export function PlanGate({ children }: { children: (plan: PlanResponse, banner: ReactNode) => ReactNode }) {
  const t = useT();
  const q = usePlan();
  const { units, cycleLength, setCycle } = useCycleStore();
  const cc = q.data?.location.country_code;
  useEffect(() => { if (cc && unitsForCountry(cc) !== units) setCycle({ units: unitsForCountry(cc) }); }, [cc, units, setCycle]);

  const waking = useAfterDelay(q.isPending, SLOW_LOAD_MS);
  const code = q.error instanceof ApiError ? q.error.code : "network";
  if (!q.data) {
    if (q.isPending) {
      return (
        <>
          <Spinner label={t("common.loading")} />
          {waking && <p data-testid="wake-notice" role="status" className="rounded-2xl bg-brand-soft p-4 text-center font-semibold">{t("common.waking")}</p>}
        </>
      );
    }
    return (
      <Card className="space-y-3">
        <h1 className="text-xl font-extrabold">{t("state.error_title")}</h1>
        <p role="alert">{t(errorKeyFor(code, false), { n: cycleLength })}</p>
        <div className="flex gap-2">
          {isRetryable(code) && <Button onClick={() => q.refetch()}>{t("common.retry")}</Button>}
          <Link to="/setup" className="inline-flex items-center rounded-full border border-line bg-white px-5 font-bold hover:border-teal">{t("nav.settings")}</Link>
        </div>
      </Card>
    );
  }
  const banner = q.isError
    ? <p role="alert" className="rounded-2xl bg-brand-soft p-3 font-semibold">{t(errorKeyFor(code), { n: cycleLength })}</p>
    : null;
  return <>{children(q.data, banner)}</>;
}
