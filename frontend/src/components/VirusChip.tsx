import { formatDay } from "../dates";
import { SourceName } from "../features/SourceLink";
import { useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";
import type { CommunityLevel } from "../types";

export function VirusChip({ c }: { c: CommunityLevel }) {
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
