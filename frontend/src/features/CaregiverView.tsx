import * as Tabs from "@radix-ui/react-tabs";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { DayCell } from "../components/DayCell";
import { Legend } from "../components/Legend";
import { Card, RatingBadge, Spinner } from "../components/ui";
import { formatDay, formatLong } from "../dates";
import { errorKeyFor, renderReason, unitsForCountry } from "../format";
import { useT } from "../i18n/i18n";
import { useCycleStore, type CycleFields } from "../stores/cycle";
import type { Activity } from "../types";
import { ApiError } from "../types";
import { usePlanFor } from "../usePlan";
import { decodeShare } from "./share";
import { SourceLink } from "./SourceLink";

const ACTIVITIES: Activity[] = ["errands", "visits", "travel"];

export default function CaregiverView() {
  const t = useT();
  const { hash } = useLocation();
  const shared = useMemo(() => decodeShare(hash), [hash]);
  const { language, units, setCycle } = useCycleStore();
  const fields: CycleFields | null = shared && {
    regimenId: shared.regimenId, lastInfusion: shared.lastInfusion, cycleLength: shared.cycleLength,
    overrideStart: shared.overrideStart, overrideEnd: shared.overrideEnd, location: shared.location,
    gcsf: shared.gcsf, manualFluLevel: shared.manualFluLevel,
  };
  const q = usePlanFor(fields);
  const [activity, setActivity] = useState<Activity>("errands");
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => { if (shared && shared.language !== language) setCycle({ language: shared.language }); }, [shared, language, setCycle]);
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
    return <Card><p role="alert">{t(errorKeyFor(code), { n: shared.cycleLength })}</p></Card>;
  }
  const plan = q.data;
  const w = plan.nadir_window;
  const day = plan.days.find((d) => d.date === selected);
  return (
    <div className="space-y-4">
      <p className="rounded bg-blue-100 px-3 py-2 font-semibold text-blue-950">{banner} · {t("share.readonly")}</p>
      <h1 className="text-2xl font-extrabold">{t("calendar.title")}</h1>
      <Card className="border-blue-800">
        <p className="font-bold">{w ? t("calendar.window", { start: formatDay(w.start_date, language), end: formatDay(w.end_date, language) }) : t("calendar.no_window")}</p>
      </Card>
      <ul className="grid gap-2 sm:grid-cols-3">
        {plan.community.map((c) => (
          <li key={c.virus} className="rounded-lg border border-slate-300 bg-white p-3">
            <p className="font-bold">{t(`virus.${c.virus}`)}: {t(c.level === null ? "level.no_data" : c.label_key)}</p>
            <p className="text-sm text-slate-700">{c.region}{c.week_end && ` · ${t("calendar.week_ending", { date: formatDay(c.week_end, language) })}`}</p>
          </li>
        ))}
      </ul>
      <Tabs.Root value={activity} onValueChange={(v) => setActivity(v as Activity)}>
        <Tabs.List className="mb-2 flex gap-2" aria-label="Activity">
          {ACTIVITIES.map((a) => (
            <Tabs.Trigger key={a} value={a} className="flex-1 rounded-lg border border-slate-400 bg-white px-3 py-2 font-semibold data-[state=active]:bg-blue-800 data-[state=active]:text-white">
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
      <Link to="/welcome" className="inline-flex underline">{t("share.get_own")}</Link>
    </div>
  );
}
