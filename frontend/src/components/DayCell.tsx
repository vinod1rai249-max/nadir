import { Snowflake, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDay, formatWeekday } from "../dates";
import { useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";
import type { Activity, DayPlan } from "../types";
import { RATING_STYLE, RatingBadge } from "./ui";

// Phases are told apart by their word and a left rule, never by colour alone; yellow marks the nadir window only.
const PHASE_BG = { infusion: "bg-[#e6eeee]", baseline: "bg-white", lower: "bg-panel", nadir: "bg-brand-soft" } as const;

export function DayCell({ day, activity, isEvent, onSelect, selected }: {
  day: DayPlan; activity: Activity; isEvent: boolean; onSelect?: (date: string) => void; selected?: boolean;
}) {
  const t = useT();
  const lang = useCycleStore((s) => s.language);
  const cls = `flex min-h-28 w-full flex-col gap-1 rounded-2xl border p-2 text-left text-sm ${PHASE_BG[day.phase]} ${selected ? "border-teal ring-2 ring-teal" : "border-line"}`;
  const Wrapper = (p: { children: React.ReactNode }) => onSelect
    ? <button type="button" aria-pressed={selected} onClick={() => onSelect(day.date)} className={cls}>{p.children}</button>
    : <Link to={`/day/${day.date}`} className={cls}>{p.children}</Link>;
  return (
    <Wrapper>
      <span className="flex items-center justify-between font-bold">
        <span>{formatWeekday(day.date, lang)} {formatDay(day.date, lang)}</span>
        {day.weather?.icy && <Snowflake aria-label={t("calendar.icy")} size={16} />}
        {isEvent && <Star aria-label={t("calendar.event", { title: t("calendar.event_party") })} size={16} />}
      </span>
      <span className="sr-only"> {t(`activity.${activity}`)}: </span>
      <RatingBadge rating={day.ratings[activity]} className="w-full justify-center !rounded-xl py-1.5 text-center text-xs leading-tight" />
      <span className="text-xs text-mute">{t(`phase.${day.phase}`)}</span>
      <span aria-hidden className="mt-auto flex gap-1">
        {(["errands", "visits", "travel"] as Activity[]).map((a) => (
          <span key={a} className={`h-2 w-2 rounded-full ${RATING_STYLE[day.ratings[a]].bar}`} />
        ))}
      </span>
    </Wrapper>
  );
}
