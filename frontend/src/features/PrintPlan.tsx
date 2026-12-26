import { BackLink } from "../components/BackLink";
import { Printer } from "lucide-react";
import { Button, Spinner } from "../components/ui";
import { formatDay, formatWeekday } from "../dates";
import { feverThreshold } from "../format";
import { tEn, useIsTranslated, useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";
import type { Activity } from "../types";
import { usePlan } from "../usePlan";
import { useSources } from "./SourceLink";

const ACTIVITIES: Activity[] = ["errands", "visits", "travel"];
const SHORT_SOURCES = ["oncolink_neutropenia", "oncolink_fever", "cdc_preventing", "cdc_wastewater", "who_flunet", "open_meteo"];

export default function PrintPlan() {
  const t = useT();
  const { language: lang, units, phone, firstName } = useCycleStore();
  const translated = useIsTranslated();
  const q = usePlan();
  const src = useSources();
  if (!q.data) return q.isPending ? <Spinner label={t("common.loading")} /> : <p role="alert">{t("state.error_title")}</p>;
  const plan = q.data;
  const w = plan.nadir_window;
  return (
    <div>
      <div className="no-print mb-3 flex flex-wrap items-center gap-2">
        <BackLink />
        <Button onClick={() => window.print()}><Printer aria-hidden size={18} />{t("print.button")}</Button>
      </div>
      <article className="print-plan space-y-2">
        <h1>{t("print.title")}{firstName && ` · ${firstName}`}</h1>
        <p>{w ? t("calendar.window", { start: formatDay(w.start_date, lang), end: formatDay(w.end_date, lang) }) : t("calendar.no_window")} · {t("setup.assumes_schedule")}</p>
        <table>
          <thead>
            <tr><th>{t("nav.home")}</th><th>{t("phase.nadir").split(" (")[0]}</th>{ACTIVITIES.map((a) => <th key={a}>{t(`activity.${a}`)}</th>)}</tr>
          </thead>
          <tbody>
            {plan.days.map((d) => (
              <tr key={d.date}>
                <td>{formatWeekday(d.date, lang)} {formatDay(d.date, lang)}</td>
                <td>{t(`phase.${d.phase}`)}</td>
                {ACTIVITIES.map((a) => <td key={a}>{t(`rating.${d.ratings[a]}`)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        <p>{plan.community.map((c) => `${t(`virus.${c.virus}`)}: ${t(c.level === null ? "level.no_data" : c.label_key)}${c.set_by_user ? ` (${t("calendar.set_by_you")})` : ""}${c.stale && c.level !== null ? ` (${t("sources.stale")})` : ""}${c.week_end ? ` (${t("calendar.week_ending", { date: formatDay(c.week_end, lang) })})` : ""}`).join(" · ")}</p>
        {plan.notes.includes("stale_data") && <p>{t("note.stale_data")}</p>}
        <h2>{t("fever.title")}</h2>
        <p>{t("fever.rule", { threshold: feverThreshold(units) })} {t("fever.call_now")} {phone && `${t("fever.saved_number")}: ${phone}`}</p>
        <h2>{t("print.team_days")}</h2>
        <div className="lines" aria-label={t("print.team_lines")}><span /><span /></div>
        <h2>{t("sources.title")}</h2>
        <p>{src.data?.filter((s) => SHORT_SOURCES.includes(s.id)).map((s) => `${s.title} (${s.url})`).join("; ")}</p>
        <p>{t("sources.window_note")}</p>
        <p><strong>{t("disclaimer.text")}</strong></p>
        {translated && (
          <div lang="en">
            <p>{tEn("fever.rule", { threshold: feverThreshold(units) })} {tEn("fever.call_now")}</p>
            <p><strong>{tEn("disclaimer.text")}</strong></p>
          </div>
        )}
      </article>
    </div>
  );
}
