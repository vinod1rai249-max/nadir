import { BackLink } from "../components/BackLink";
import { Card } from "../components/ui";
import { localeFor } from "../i18n/registry";
import { useT, tEn, useIsTranslated } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";
import { usePlan } from "../usePlan";
import { useSources } from "./SourceLink";

export default function Sources() {
  const t = useT();
  const language = useCycleStore((s) => s.language);
  const translated = useIsTranslated();
  const src = useSources();
  const plan = usePlan();
  return (
    <div className="space-y-4">
      <BackLink />
      <h1 className="text-2xl font-extrabold">{t("sources.title")}</h1>
      <Card className="border-teal/40 bg-panel">
        <h2 className="font-bold">{t("disclaimer.title")}</h2>
        <p>{t("disclaimer.text")}</p>
        {translated && <p lang="en" className="mt-2 border-t pt-2">{tEn("disclaimer.text")}</p>}
      </Card>
      <p>{t("sources.window_note")}</p>
      <p className="rounded-xl border border-line bg-panel p-3 text-sm text-text2">{t("sources.review_note")}</p>
      {plan.data && (
        <Card>
          <h2 className="mb-1 font-bold">{t("sources.freshness")}</h2>
          <ul className="space-y-1">
            {Object.entries(plan.data.data_freshness).map(([feed, f]) => (
              <li key={feed}>
                <span className="font-semibold">{feed}</span>: {f.fetched_at ? t("sources.fetched", { when: new Date(f.fetched_at).toLocaleString(localeFor(language)) }) : "—"}
                {f.stale && <strong> · {t("sources.stale")}</strong>}
              </li>
            ))}
          </ul>
        </Card>
      )}
      <p><a href="https://github.com/vinod1rai249-max/nadir/issues/new/choose" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-5 font-semibold underline">{t("sources.feedback")}</a></p>
      <ul className="space-y-3">
        {src.data?.map((s) => (
          <li key={s.id}>
            <Card>
              {s.url ? <a href={s.url} target="_blank" rel="noreferrer" className="btn-inline font-semibold text-ink underline">{s.title}</a> : <span className="font-semibold">{s.title}</span>}
              <p className="text-sm">{t("sources.used_for", { what: s.used_for })}</p>
              <p className="text-sm text-mute">{t("sources.accessed", { date: s.accessed })}</p>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
