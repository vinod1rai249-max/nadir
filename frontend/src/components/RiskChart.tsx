import { Link } from "react-router-dom";
import { barHeightPct, nadirSpan, wavePath } from "../chart";
import { dayOfMonth, formatWeekday } from "../dates";
import { useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";
import type { Activity, DayPlan, Phase } from "../types";
import { RATING_STYLE } from "./ui";

const ICON_H = 44, PLOT_H = 144, LABEL_H = 48;
const ACTIVITIES: Activity[] = ["errands", "visits", "travel"];

/** 14-day (or 7-day) exposure bars with a wave over the tops and the nadir window shaded. Bars link to the day. */
export function RiskChart({ days, selected }: { days: DayPlan[]; selected?: string }) {
  const t = useT();
  const lang = useCycleStore((s) => s.language);
  const n = days.length;
  const span = nadirSpan(days);
  const max = days[0]?.exposure.max ?? 5;
  return (
    <div className="relative" style={{ height: ICON_H + PLOT_H + LABEL_H }}>
      {span && (
        <div aria-hidden className="absolute inset-y-0 rounded-2xl bg-brand-soft"
          style={{ left: `${(span.start / n) * 100}%`, width: `${((span.end - span.start + 1) / n) * 100}%` }} />
      )}
      <svg aria-hidden className="pointer-events-none absolute left-0 z-20 w-full overflow-visible" style={{ top: ICON_H, height: PLOT_H }}
        viewBox={`0 0 ${n * 100} 100`} preserveAspectRatio="none">
        <path d={wavePath(days.map((d) => d.exposure.total), n * 100, 100, max)} fill="none" stroke="#004349" strokeWidth="2.5"
          vectorEffect="non-scaling-stroke" strokeLinecap="round" />
      </svg>
      <div className="relative z-10 grid h-full" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {days.map((d, i) => {
          return (
            <Link key={d.date} to={`/day/${d.date}`}
              className={`flex flex-col items-center rounded-xl ${selected === d.date ? "bg-black/10" : ""}`} style={{ minHeight: 0 }}>
              <span className="flex flex-col items-center justify-center gap-px" style={{ height: ICON_H }}>
                {ACTIVITIES.map((a) => {
                  const { text, Icon } = RATING_STYLE[d.ratings[a]];
                  return <span key={a} data-activity={a} className={text}><Icon aria-hidden size={12} /></span>;
                })}
              </span>
              <span className="flex w-full items-end justify-center" style={{ height: PLOT_H }}>
                <span className="w-3/5 rounded-t-xl bg-teal" style={{ height: `${barHeightPct(d.exposure.total, d.exposure.max)}%` }} />
              </span>
              <span className={`flex flex-col items-center pt-1 text-[11px] leading-tight ${i === 0 ? "border-b-4 border-teal font-extrabold" : "font-semibold"}`}
                style={{ height: LABEL_H }}>
                <span>{formatWeekday(d.date, lang)}</span>
                <span className="num text-sm">{dayOfMonth(d.date)}</span>
              </span>
              <span className="sr-only">: {t(`phase.${d.phase}`)}, {t("day.score_total", { total: d.exposure.total, max: d.exposure.max })}, {ACTIVITIES.map((a) => `${t(`activity.${a}`)} ${t(`rating.${d.ratings[a]}`)}`).join(", ")}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

const PHASE_BAR: Record<Phase, { h: number; cls: string }> = {
  infusion: { h: 12, cls: "bg-amber" },
  baseline: { h: 12, cls: "bg-stone-400" },
  lower: { h: 50, cls: "bg-stone-600" },
  nadir: { h: 100, cls: "bg-teal" },
};

/** Whole-cycle strip: the typical phase of every cycle day, today marked. Not interactive. */
export function CycleChart({ phases, day, ariaLabel }: { phases: Phase[]; day: number; ariaLabel: string }) {
  const n = phases.length;
  const first = phases.indexOf("nadir");
  const last = phases.lastIndexOf("nadir");
  return (
    <div role="img" aria-label={ariaLabel} className="relative" style={{ height: PLOT_H + 20 }}>
      {first >= 0 && (
        <div aria-hidden className="absolute inset-y-0 rounded-2xl bg-brand-soft"
          style={{ left: `${(first / n) * 100}%`, width: `${((last - first + 1) / n) * 100}%` }} />
      )}
      <div aria-hidden className="relative z-10 grid h-full items-end gap-px" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {phases.map((p, i) => (
          <span key={i} className="flex flex-col items-center justify-end" style={{ height: "100%" }}>
            <span className={`w-4/5 rounded-t-md ${PHASE_BAR[p].cls}`} style={{ height: `${(PHASE_BAR[p].h / 100) * PLOT_H}px` }} />
            <span className={`mt-1 h-1 w-full rounded ${i === day ? "bg-teal" : "bg-transparent"}`} />
          </span>
        ))}
      </div>
    </div>
  );
}
