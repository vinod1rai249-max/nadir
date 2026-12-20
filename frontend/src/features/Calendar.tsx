import * as Tabs from "@radix-ui/react-tabs";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { DayCell } from "../components/DayCell";
import { ManualFlu } from "../components/ManualFlu";
import { Legend } from "../components/Legend";
import { ShareDialog } from "../components/ShareDialog";
import { Button, Card, Spinner } from "../components/ui";
import { formatDay } from "../dates";
import { errorKeyFor, isRetryable, unitsForCountry } from "../format";
import { useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";
import type { Activity, CommunityLevel } from "../types";
import { ApiError } from "../types";
import { usePlan } from "../usePlan";
import { SourceName } from "./SourceLink";
import { hasManualFlu, needsManualFlu, showStaleBanner } from "./states";

const ACTIVITIES: Activity[] = ["errands", "visits", "travel"];

function VirusChip({ c }: { c: CommunityLevel }) {
  const t = useT();
  const lang = useCycleStore((s) => s.language);
  return (
    <li className="rounded-lg border border-slate-300 bg-white p-3">
      <p className="font-bold">{t(`virus.${c.virus}`)}: {t(c.level === null ? "level.no_data" : c.label_key)}</p>
      <p className="text-sm text-slate-700">
        {c.region}
        {c.week_end && ` · ${t("calendar.week_ending", { date: formatDay(c.week_end, lang) })}`}
        {c.set_by_user && ` · ${t("calendar.set_by_you")}`}
        {c.site_count !== null && ` · ${t("calendar.sites", { n: c.site_count })}`}
        {c.virus === "flu" && !c.set_by_user && ` · ${t("calendar.national_note")}`}
      </p>
      <p className="text-xs text-slate-700"><SourceName id={c.source_id} />{c.stale && c.level !== null && ` · ${t("sources.stale")}`}</p>
    </li>
  );
}

export default function Calendar() {
  const t = useT();
  const { language: lang, demoEventDate, units, cycleLength, setCycle } = useCycleStore();
  const q = usePlan();
  const [activity, setActivity] = useState<Activity>("errands");
  const cc = q.data?.location.country_code;
  useEffect(() => { if (cc && unitsForCountry(cc) !== units) setCycle({ units: unitsForCountry(cc) }); }, [cc, units, setCycle]);

  const code = q.error instanceof ApiError ? q.error.code : "network";
  if (!q.data) {
    if (q.isPending) return <Spinner label={t("common.loading")} />;
    return (
      <Card className="space-y-3">
        <h1 className="text-xl font-bold">{t("state.error_title")}</h1>
        <p role="alert">{t(errorKeyFor(code), { n: cycleLength })}</p>
        <div className="flex gap-2">
          {isRetryable(code) && <Button onClick={() => q.refetch()}>{t("common.retry")}</Button>}
          <Link to="/setup" className="inline-flex items-center rounded-lg border border-slate-400 bg-white px-4 font-semibold">{t("nav.setup")}</Link>
        </div>
      </Card>
    );
  }
  const plan = q.data;
  const w = plan.nadir_window;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">{t("calendar.title")}</h1>
      {q.isError && <p role="alert" className="rounded bg-amber-100 p-2 text-amber-950">{t(errorKeyFor(code), { n: cycleLength })}</p>}
      <p className="text-sm text-slate-700">
        {t("calendar.place", { place: [plan.location.name, plan.location.admin1, plan.location.country ?? plan.location.country_code].filter(Boolean).join(", ") })}
      </p>
      <Card className="border-blue-800">
        <p className="font-bold">
          {w ? t("calendar.window", { start: formatDay(w.start_date, lang), end: formatDay(w.end_date, lang) }) : t("calendar.no_window")}
        </p>
        <p className="text-sm text-slate-700">{t("calendar.phase_note")}</p>
        {w && <p className="text-sm text-slate-700">{t("calendar.window_source", { source: "" })}<SourceName id={w.source_id} /></p>}
      </Card>
      <section aria-labelledby="virus-h">
        <h2 id="virus-h" className="mb-2 font-bold">{t("calendar.viruses")}</h2>
        <ul className="grid gap-2 sm:grid-cols-3">{plan.community.map((c) => <VirusChip key={c.virus} c={c} />)}</ul>
      </section>
      {showStaleBanner(plan.notes, plan.community) && <p role="status" className="rounded bg-amber-100 p-2 text-amber-950">{t("state.stale_banner")}</p>}
      {(needsManualFlu(plan.community) || hasManualFlu(plan.community)) && <ManualFlu />}
      {plan.notes.map((n) => <p key={n} className="rounded bg-slate-100 p-2 text-sm">{t(`note.${n}`)}</p>)}
      <Tabs.Root value={activity} onValueChange={(v) => setActivity(v as Activity)}>
        <Tabs.List className="mb-2 flex gap-2" aria-label="Activity">
          {ACTIVITIES.map((a) => (
            <Tabs.Trigger key={a} value={a}
              className="flex-1 rounded-lg border border-slate-400 bg-white px-3 py-2 font-semibold data-[state=active]:bg-blue-800 data-[state=active]:text-white">
              {t(`activity.${a}`)}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {ACTIVITIES.map((a) => (
          <Tabs.Content key={a} value={a}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {plan.days.map((d) => <DayCell key={d.date} day={d} activity={a} isEvent={d.date === demoEventDate} />)}
            </div>
          </Tabs.Content>
        ))}
      </Tabs.Root>
      <p className="text-sm text-slate-700">{t("calendar.tap_day")}</p>
      <div className="flex flex-wrap gap-2">
        <ShareDialog />
        <Link to="/print" className="inline-flex items-center rounded-lg border border-slate-400 bg-white px-4 font-semibold">{t("nav.print")}</Link>
      </div>
      <Legend />
    </div>
  );
}
