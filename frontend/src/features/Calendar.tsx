import * as Tabs from "@radix-ui/react-tabs";
import { useState } from "react";
import { Link } from "react-router-dom";
import { DayCell } from "../components/DayCell";
import { Legend } from "../components/Legend";
import { PlanGate } from "../components/PlanGate";
import { PlanNotices } from "../components/PlanNotices";
import { VirusChip } from "../components/VirusChip";
import { Card } from "../components/ui";
import { formatDay } from "../dates";
import { useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";
import type { Activity, PlanResponse } from "../types";
import { SourceName } from "./SourceLink";

const ACTIVITIES: Activity[] = ["errands", "visits", "travel"];

function CalendarBody({ plan, banner }: { plan: PlanResponse; banner: React.ReactNode }) {
  const t = useT();
  const { language: lang, demoEventDate } = useCycleStore();
  const [activity, setActivity] = useState<Activity>("errands");
  const w = plan.nadir_window;
  const place = [plan.location.name, plan.location.admin1, plan.location.country ?? plan.location.country_code].filter(Boolean).join(", ");
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold">{t("calendar.title")}</h1>
      {banner}
      <p className="text-sm text-mute">{t("calendar.place", { place })}</p>
      <Card className="border-0 !bg-brand-soft">
        <p className="font-extrabold">
          {w ? t("calendar.window", { start: formatDay(w.start_date, lang), end: formatDay(w.end_date, lang) }) : t("calendar.no_window")}
        </p>
        <p className="text-sm">{t("calendar.phase_note")}</p>
        {w && <p className="text-sm">{t("calendar.window_source", { source: "" })}<SourceName id={w.source_id} /></p>}
      </Card>
      <section aria-labelledby="virus-h" className="space-y-2">
        <h2 id="virus-h" className="font-extrabold">{t("calendar.viruses")}</h2>
        <ul className="grid gap-2 sm:grid-cols-3">{plan.community.map((c) => <VirusChip key={c.virus} c={c} />)}</ul>
      </section>
      <PlanNotices plan={plan} />
      <Tabs.Root value={activity} onValueChange={(v) => setActivity(v as Activity)}>
        <Tabs.List className="mb-2 flex gap-2" aria-label="Activity">
          {ACTIVITIES.map((a) => (
            <Tabs.Trigger key={a} value={a}
              className="flex-1 rounded-full border border-line bg-white px-3 py-2 font-bold data-[state=active]:bg-teal data-[state=active]:text-white">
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
      <p className="text-sm text-mute">{t("calendar.tap_day")}</p>
      <Link to="/print" className="inline-flex items-center rounded-full border border-line bg-white px-5 font-bold hover:border-teal">{t("nav.print")}</Link>
      <Legend />
    </div>
  );
}

export default function Calendar() {
  return <PlanGate>{(plan, banner) => <CalendarBody plan={plan} banner={banner} />}</PlanGate>;
}
