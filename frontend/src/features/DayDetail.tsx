import { Link, useParams } from "react-router-dom";
import { Card, RatingBadge, Spinner } from "../components/ui";
import { formatDay, formatLong } from "../dates";
import { formatTemp, renderReason } from "../format";
import { useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";
import type { Activity } from "../types";
import { usePlan } from "../usePlan";
import { SourceLink } from "./SourceLink";

const ACTIVITIES: Activity[] = ["errands", "visits", "travel"];

export default function DayDetail() {
  const t = useT();
  const { date = "" } = useParams();
  const { language: lang, units } = useCycleStore();
  const q = usePlan();
  if (q.isPending) return <Spinner label={t("common.loading")} />;
  const day = q.data?.days.find((d) => d.date === date);
  if (!day) return <Card><Link to="/" className="underline">{t("common.back")}</Link></Card>;
  return (
    <div className="space-y-4">
      <Link to="/" className="inline-flex items-center underline">← {t("common.back")}</Link>
      <h1 className="text-2xl font-extrabold">{t("day.ratings", { date: formatLong(day.date, lang) })}</h1>
      <p>{t("day.cycle_day", { n: day.cycle_day })} · {t(`phase.${day.phase}`)}</p>
      <Card>
        <ul className="space-y-3">
          {ACTIVITIES.map((a) => {
            const better = day.better_day[a];
            const betterDay = better ? q.data!.days.find((d) => d.date === better) : null;
            return (
              <li key={a} className="flex flex-wrap items-center gap-2">
                <span className="w-24 font-semibold">{t(`activity.${a}`)}</span>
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
      </Card>
      <Card>
        <h2 className="mb-2 font-bold">{t("day.why")}</h2>
        <ul className="space-y-2">
          {day.reasons.map((r, i) => {
            const out = renderReason(r, t, lang, units);
            return <li key={i}><p>{out.text}</p><SourceLink id={out.sourceId} /></li>;
          })}
        </ul>
        {day.weather && (
          <p className="mt-3 text-sm">{t("day.weather", { min: formatTemp(day.weather.temp_min_c, units), max: formatTemp(day.weather.temp_max_c, units) })}</p>
        )}
      </Card>
      {ACTIVITIES.map((a) => (
        <Card key={a}>
          <h2 className="mb-2 font-bold">{t("day.precautions", { activity: t(`activity.${a}`) })}</h2>
          <ul className="list-disc space-y-1 pl-5">
            {(day.precautions?.[a] ?? []).map((p) => <li key={p.key}>{t(p.key)} <SourceLink id={p.source_id} /></li>)}
          </ul>
        </Card>
      ))}
    </div>
  );
}
