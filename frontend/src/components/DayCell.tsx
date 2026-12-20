import { Snowflake, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDay, formatWeekday } from "../dates";
import { useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";
import type { Activity, DayPlan } from "../types";
import { RatingBadge } from "./ui";

const PHASE_BG = { infusion: "bg-violet-100", baseline: "bg-white", lower: "bg-amber-50", nadir: "bg-red-50 border-red-400" } as const;
const DOT = { go: "bg-green-700", care: "bg-amber-600", avoid: "bg-red-700" } as const;

export function DayCell({ day, activity, isEvent, onSelect, selected }: {
  day: DayPlan; activity: Activity; isEvent: boolean; onSelect?: (date: string) => void; selected?: boolean;
}) {
  const t = useT();
  const lang = useCycleStore((s) => s.language);
  const label = `${formatDay(day.date, lang)}, ${t(`activity.${activity}`)}: ${t(`rating.${day.ratings[activity]}`)}, ${t(`phase.${day.phase}`)}`;
  const cls = `flex min-h-28 w-full flex-col gap-1 rounded-lg border p-2 text-left text-sm ${PHASE_BG[day.phase]} ${selected ? "border-blue-800 ring-2 ring-blue-800" : "border-slate-300"}`;
  const Wrapper = (p: { children: React.ReactNode }) => onSelect
    ? <button type="button" aria-label={label} aria-pressed={selected} onClick={() => onSelect(day.date)} className={cls}>{p.children}</button>
    : <Link to={`/day/${day.date}`} aria-label={label} className={cls}>{p.children}</Link>;
  return (
    <Wrapper>
      <span className="flex items-center justify-between font-semibold">
        <span>{formatWeekday(day.date, lang)} {formatDay(day.date, lang)}</span>
        {day.weather?.icy && <Snowflake aria-label={t("calendar.icy")} size={16} />}
        {isEvent && <Star aria-label={t("calendar.event", { title: t("calendar.event_party") })} size={16} className="text-blue-800" />}
      </span>
      <RatingBadge rating={day.ratings[activity]} />
      <span className="text-xs text-slate-700">{t(`phase.${day.phase}`)}</span>
      <span aria-hidden className="mt-auto flex gap-1">
        {(["errands", "visits", "travel"] as Activity[]).map((a) => (
          <span key={a} className={`h-2 w-2 rounded-full ${DOT[day.ratings[a]]}`} />
        ))}
      </span>
    </Wrapper>
  );
}
