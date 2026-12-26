import * as Tabs from "@radix-ui/react-tabs";
import { useState } from "react";
import { Link } from "react-router-dom";
import { cycleSummary, rangeDays, tileVirus } from "../chart";
import { CycleChart, RiskChart } from "../components/RiskChart";
import { PlanGate } from "../components/PlanGate";
import { PlanNotices } from "../components/PlanNotices";
import { VirusChip } from "../components/VirusChip";
import { Card, HeroCard, RatingBadge, StatTile } from "../components/ui";
import { formatDay, formatLong } from "../dates";
import { formatTemp } from "../format";
import { useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";
import type { Activity, PlanResponse, Rating } from "../types";

const ACTIVITIES: Activity[] = ["errands", "visits", "travel"];
type Range = "7d" | "14d" | "cycle";

function Today({ plan, banner }: { plan: PlanResponse; banner: React.ReactNode }) {
  const t = useT();
  const { language: lang, units, demoEventDate } = useCycleStore();
  const [range, setRange] = useState<Range>("14d");
  const today = plan.days[0];
  const w = plan.nadir_window;
  const virus = tileVirus(plan.community);
  const summary = cycleSummary(plan.cycle.phases);
  const place = [plan.location.name, plan.location.admin1, plan.location.country ?? plan.location.country_code].filter(Boolean).join(", ");
  const tab = "flex-1 rounded-full px-4 py-2 font-bold data-[state=active]:bg-teal data-[state=active]:text-white";
  return (
    <div className="space-y-4">
      <h1 className="sr-only">{t("today.title")}</h1>
      {banner}
      <HeroCard aria-label={t("today.caption")}>
        <p className="font-bold">{t("today.caption")} · {formatLong(today.date, lang)}</p>
        <div className="mt-3 flex items-end gap-3">
          <p aria-hidden className="num text-[7rem] text-amber">{plan.cycle.day}</p>
          <p className="pb-3 text-lg font-extrabold">{t("today.day_of", { n: plan.cycle.day, len: plan.cycle.length })}</p>
        </div>
        <p className="text-2xl font-extrabold">{t(`phase.${today.phase}`)}</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {ACTIVITIES.map((a) => (
            <li key={a} className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-text">
              <span className="text-sm font-bold">{t(`activity.${a}`)}</span>
              <RatingBadge rating={today.ratings[a] as Rating} />
            </li>
          ))}
        </ul>
        {demoEventDate && (
          <p className="mt-3 text-sm font-semibold">{t("calendar.event", { title: t("calendar.event_party") })} · {formatDay(demoEventDate, lang)}</p>
        )}
      </HeroCard>

      <div className="grid grid-cols-2 gap-3">
        <StatTile
          label={t("tile.virus")}
          value={virus ? <>{virus.level}<span className="ml-1 text-xl font-bold">{t("tile.virus_scale")}</span></> : "—"}
          sub={virus
            ? `${t(`virus.${virus.virus}`)} · ${t(virus.label_key)}${virus.set_by_user ? ` · ${t("calendar.set_by_you")}` : ""}`
            : t("level.no_data")}
        />
        <StatTile
          label={t("tile.low")}
          value={today.weather ? formatTemp(today.weather.temp_min_c, units) : "—"}
          sub={today.weather ? (today.weather.icy ? t("tile.low_icy") : t("tile.low_ok")) : t("tile.low_none")}
        />
      </div>

      <Card>
        <Tabs.Root value={range} onValueChange={(v) => setRange(v as Range)}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold">{t("chart.title")}</h2>
            <Tabs.List aria-label={t("today.range")} className="flex gap-1 rounded-full bg-panel p-1">
              <Tabs.Trigger value="7d" className={tab}>{t("today.tab_7d")}</Tabs.Trigger>
              <Tabs.Trigger value="14d" className={tab}>{t("today.tab_14d")}</Tabs.Trigger>
              <Tabs.Trigger value="cycle" className={tab}>{t("today.tab_cycle")}</Tabs.Trigger>
            </Tabs.List>
          </div>
          {(["7d", "14d"] as const).map((r) => (
            <Tabs.Content key={r} value={r} className="mt-4">
              <div role="group" aria-label={t("chart.aria", { from: formatDay(rangeDays(plan.days, r)[0].date, lang), to: formatDay(rangeDays(plan.days, r).slice(-1)[0].date, lang) })}>
                <RiskChart days={rangeDays(plan.days, r)} />
              </div>
              <ul className="mt-3 flex flex-wrap gap-2" aria-label={t("legend.title")}>
                {(["go", "care", "avoid"] as Rating[]).map((x) => <li key={x}><RatingBadge rating={x} /></li>)}
              </ul>
              <p className="mt-2 text-sm text-mute">{t("chart.note", { max: today.exposure.max })}</p>
            </Tabs.Content>
          ))}
          <Tabs.Content value="cycle" className="mt-4">
            <CycleChart phases={plan.cycle.phases} day={plan.cycle.day} ariaLabel={t("chart.cycle_aria", { len: plan.cycle.length })} />
            <p className="mt-2 text-sm">{summary ? t("chart.cycle_summary", { start: summary.start, end: summary.end, day: plan.cycle.day }) : ""}</p>
            <p className="mt-1 text-sm text-mute">{t("chart.cycle_note")}</p>
          </Tabs.Content>
        </Tabs.Root>
        <div className="mt-3 flex items-center gap-2 text-sm font-semibold">
          <span aria-hidden className="inline-block h-4 w-6 rounded bg-brand-soft ring-1 ring-ink/30" />
          <span>{w ? t("calendar.window", { start: formatDay(w.start_date, lang), end: formatDay(w.end_date, lang) }) : t("calendar.no_window")}</span>
        </div>
        <p className="mt-1 text-sm text-mute">{t("chart.nadir_window")} · {t("calendar.phase_note")}</p>
      </Card>

      <p className="text-sm text-mute">{t("calendar.place", { place })}</p>
      <PlanNotices plan={plan} />
      <section aria-labelledby="virus-h" className="space-y-2">
        <h2 id="virus-h" className="font-extrabold">{t("calendar.viruses")}</h2>
        <ul className="grid gap-2 sm:grid-cols-3">{plan.community.map((c) => <VirusChip key={c.virus} c={c} />)}</ul>
      </section>
      <Link to="/calendar" className="inline-flex items-center rounded-full border border-line bg-white px-5 font-bold hover:border-teal">{t("nav.calendar")} →</Link>
    </div>
  );
}

export default function TodayScreen() {
  return <PlanGate>{(plan, banner) => <Today plan={plan} banner={banner} />}</PlanGate>;
}

