import { Link, useParams } from "react-router-dom";
import { PlanGate } from "../components/PlanGate";
import { RiskChart } from "../components/RiskChart";
import { Card, HeroCard, RatingBadge } from "../components/ui";
import { formatDay, formatLong } from "../dates";
import { formatTemp, renderReason } from "../format";
import { useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";
import type { Activity, PlanResponse } from "../types";
import { SourceLink } from "./SourceLink";

const ACTIVITIES: Activity[] = ["errands", "visits", "travel"];

const factorOf = (key: string): "phase" | "community" | "icy" =>
  key.startsWith("reason.community") ? "community" : key === "reason.icy" ? "icy" : "phase";

function Day({ plan, date }: { plan: PlanResponse; date: string }) {
  const t = useT();
  const { language: lang, units } = useCycleStore();
  const day = plan.days.find((d) => d.date === date);
  if (!day) return <Card><Link to="/" className="underline">{t("common.back")}</Link></Card>;
  return (
    <div className="space-y-4">
      <Link to="/" className="inline-flex items-center underline">← {t("common.back")}</Link>
      <HeroCard>
        <h1 className="text-2xl font-extrabold">{t("day.ratings", { date: formatLong(day.date, lang) })}</h1>
        <div className="mt-2 flex items-end gap-3">
          <p aria-hidden className="num text-8xl">{day.cycle_day}</p>
          <p className="pb-2 font-bold">{t("day.cycle_day", { n: day.cycle_day })} · {t(`phase.${day.phase}`)}</p>
        </div>
        <ul className="mt-4 space-y-2">
          {ACTIVITIES.map((a) => {
            const better = day.better_day[a];
            const betterDay = better ? plan.days.find((d) => d.date === better) : null;
            return (
              <li key={a} className="flex flex-wrap items-center gap-2 rounded-2xl bg-white px-3 py-2">
                <span className="w-24 font-bold">{t(`activity.${a}`)}</span>
                <RatingBadge rating={day.ratings[a]} />
                {day.ratings[a] !== "go" && (
                  <span className="text-sm">
                    {betterDay
                      ? <Link to={`/day/${betterDay.date}`} className="underline">{t("day.better", { date: formatDay(betterDay.date, lang), rating: t(`rating.${betterDay.ratings[a]}`) })}</Link>
                      : t("day.no_better")}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </HeroCard>

      <Card>
        <h2 className="text-lg font-extrabold">{t("day.curve_title")}</h2>
        <div className="mt-3"><RiskChart days={plan.days} selected={day.date} /></div>
        <p className="mt-2 text-sm text-mute">{t("chart.note", { max: day.exposure.max })}</p>
      </Card>

      <section aria-labelledby="why-h" className="space-y-3">
        <h2 id="why-h" className="text-lg font-extrabold">{t("day.why")}</h2>
        <p className="font-bold">{day.exposure.total > 0 ? t("day.score_total", { total: day.exposure.total, max: day.exposure.max }) : t("day.score_none")}</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {day.reasons.map((r, i) => {
            const out = renderReason(r, t, lang, units);
            return (
              <li key={i} className="rounded-3xl border border-black/10 bg-white p-4">
                <p className="num text-6xl"><span data-points>{day.exposure[factorOf(r.key)]}</span><span className="text-3xl"> {t("day.points_of", { total: day.exposure.total })}</span></p>
                <div aria-hidden className="mt-1 h-2 rounded-full bg-black/10">
                  <div className="h-2 rounded-full bg-ink" style={{ width: `${day.exposure.total > 0 ? Math.round((day.exposure[factorOf(r.key)] / day.exposure.total) * 100) : 0}%` }} />
                </div>
                <p className="mt-1 text-xs font-semibold text-mute">{t("day.share_caption")}</p>
                <p className="mt-2">{out.text}</p>
                <SourceLink id={out.sourceId} />
              </li>
            );
          })}
        </ul>
        {day.weather && (
          <p className="text-sm">{t("day.weather", { min: formatTemp(day.weather.temp_min_c, units), max: formatTemp(day.weather.temp_max_c, units) })}</p>
        )}
      </section>

      {ACTIVITIES.map((a) => (
        <Card key={a}>
          <h2 className="mb-2 font-extrabold">{t("day.precautions", { activity: t(`activity.${a}`) })}</h2>
          <ul className="list-disc space-y-1 pl-5">
            {(day.precautions?.[a] ?? []).map((p) => <li key={p.key}>{t(p.key)} <SourceLink id={p.source_id} /></li>)}
          </ul>
        </Card>
      ))}
    </div>
  );
}

export default function DayDetail() {
  const { date = "" } = useParams();
  return <PlanGate>{(plan) => <Day plan={plan} date={date} />}</PlanGate>;
}
