import { hasManualFlu, needsManualFlu, showStaleBanner } from "../features/states";
import { useT } from "../i18n/i18n";
import type { PlanResponse } from "../types";
import { ManualFlu } from "./ManualFlu";

export function PlanNotices({ plan }: { plan: PlanResponse }) {
  const t = useT();
  return (
    <>
      {showStaleBanner(plan.notes, plan.community) && (
        <p role="status" className="rounded-2xl bg-brand-soft p-3 font-semibold">{t("state.stale_banner")}</p>
      )}
      {(needsManualFlu(plan.community) || hasManualFlu(plan.community)) && <ManualFlu />}
      {plan.notes.map((n) => <p key={n} className="rounded-2xl bg-white p-3 text-sm">{t(`note.${n}`)}</p>)}
    </>
  );
}
