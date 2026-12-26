import * as Tabs from "@radix-ui/react-tabs";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { DayCell } from "../components/DayCell";
import { VirusChip } from "../components/VirusChip";
import { Legend } from "../components/Legend";
import { Button, Card, RatingBadge, Spinner } from "../components/ui";
import { formatDay, formatLong, toIsoDate } from "../dates";
import { caregiverErrorKey, caregiverStartDate, renderReason, unitsForCountry } from "../format";
import { tEn, useIsTranslated, useT } from "../i18n/i18n";
import { useCycleStore, type CycleFields } from "../stores/cycle";
import type { Activity } from "../types";
import { ApiError } from "../types";
import { usePlanFor } from "../usePlan";
import { decodeShare } from "./share";
import { showStaleBanner } from "./states";
import { SourceLink } from "./SourceLink";

const ACTIVITIES: Activity[] = ["errands", "visits", "travel"];

export default function CaregiverView() {
  const t = useT();
  const { hash } = useLocation();
  const shared = useMemo(() => decodeShare(hash), [hash]);
  const { language, units, setCycle, enterSharedView, exitSharedView } = useCycleStore();
  const translated = useIsTranslated();
  const fields: CycleFields | null = shared && {
    regimenId: shared.regimenId, lastInfusion: shared.lastInfusion, cycleLength: shared.cycleLength,
    overrideStart: shared.overrideStart, overrideEnd: shared.overrideEnd, location: shared.location,
    gcsf: shared.gcsf, manualFluLevel: shared.manualFluLevel,
  };
  const q = usePlanFor(fields, shared ? caregiverStartDate(toIsoDate(new Date()), shared.lastInfusion) : undefined);
  const [activity, setActivity] = useState<Activity>("errands");
  const [selected, setSelected] = useState<string | null>(null);
  // apply the link's language once for viewing only; the caregiver's own saved settings are restored on leaving
  useEffect(() => {
    if (!shared) return;
    enterSharedView(shared.language);
    return exitSharedView;
  }, [shared, enterSharedView, exitSharedView]);
  const cc = q.data?.location.country_code;
  useEffect(() => { if (cc && unitsForCountry(cc) !== units) setCycle({ units: unitsForCountry(cc) }); }, [cc, units, setCycle]);

  if (!shared) {
    return (
      <Card className="space-y-3">
        <p role="alert">{t("share.bad_link")}</p>
        <Link to="/welcome" className="underline">{t("share.get_own")}</Link>
      </Card>
    );
  }
  const banner = shared.firstName
    ? t("share.banner", { name: shared.firstName, date: formatDay(shared.updated, shared.language) })
    : t("share.banner_anon", { date: formatDay(shared.updated, shared.language) });
  if (!q.data) {
    if (q.isPending) return <Spinner label={t("common.loading")} />;
    const code = q.error instanceof ApiError ? q.error.code : "network";
    return (
      <Card className="space-y-3">
        <p role="alert">{t(caregiverErrorKey(code))}</p>
        {caregiverErrorKey(code) === "share.err_offline" && <Button onClick={() => q.refetch()}>{t("common.retry")}</Button>}
      </Card>
    );
  }
  const plan = q.data;
  const w = plan.nadir_window;
  const day = plan.days.find((d) => d.date === selected);
  return (
    <div className="space-y-4">
      <p className="rounded-2xl bg-brand-soft px-4 py-2 font-bold text-ink">{banner} · {t("share.readonly")}</p>
      <h1 className="text-2xl font-extrabold">{t("calendar.title")}</h1>
      <Card className="border-teal/40 bg-panel">
        <p className="font-bold">{w ? t("calendar.window", { start: formatDay(w.start_date, language), end: formatDay(w.end_date, language) }) : t("calendar.no_window")}</p>
      </Card>
      {showStaleBanner(plan.notes, plan.community) && <p role="status" className="rounded-2xl bg-brand-soft p-3 font-semibold text-ink">{t("state.stale_banner")}</p>}
      <ul className="grid gap-2 sm:grid-cols-3">{plan.community.map((c) => <VirusChip key={c.virus} c={c} />)}</ul>
      {plan.notes.map((n) => <p key={n} className="rounded-2xl bg-white p-3 text-sm">{t(`note.${n}`)}</p>)}
      <Tabs.Root value={activity} onValueChange={(v) => setActivity(v as Activity)}>
        <Tabs.List className="mb-2 flex gap-2" aria-label="Activity">
          {ACTIVITIES.map((a) => (
            <Tabs.Trigger key={a} value={a} className="flex-1 rounded-xl border border-line bg-white px-3 py-2 font-semibold data-[state=active]:bg-teal data-[state=active]:text-white">
              {t(`activity.${a}`)}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {ACTIVITIES.map((a) => (
          <Tabs.Content key={a} value={a}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {plan.days.map((d) => <DayCell key={d.date} day={d} activity={a} isEvent={false} onSelect={setSelected} selected={d.date === selected} />)}
            </div>
          </Tabs.Content>
        ))}
      </Tabs.Root>
      {day && (
        <Card className="space-y-2" aria-live="polite">
          <h2 className="font-bold">{t("day.ratings", { date: formatLong(day.date, language) })}</h2>
          <ul className="space-y-1">{ACTIVITIES.map((a) => <li key={a} className="flex items-center gap-2"><span className="w-24 font-semibold">{t(`activity.${a}`)}</span><RatingBadge rating={day.ratings[a]} /></li>)}</ul>
          <h3 className="font-bold">{t("day.why")}</h3>
          <ul className="space-y-2">{day.reasons.map((r, i) => { const o = renderReason(r, t, language, units); return <li key={i}><p>{o.text}</p><SourceLink id={o.sourceId} /></li>; })}</ul>
        </Card>
      )}
      <Legend />
      <Card className="border-teal/40 bg-panel">
        <h2 className="font-bold">{t("disclaimer.title")}</h2>
        <p>{t("disclaimer.text")}</p>
        {translated && <p lang="en" className="mt-2 border-t pt-2">{tEn("disclaimer.text")}</p>}
      </Card>
      <Link to="/welcome" className="inline-flex underline">{t("share.get_own")}</Link>
    </div>
  );
}
