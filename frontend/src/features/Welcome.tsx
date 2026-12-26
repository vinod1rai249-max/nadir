import { useNavigate } from "react-router-dom";
import { Button, Card, HeroCard } from "../components/ui";
import { tEn, useIsTranslated, useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";

export default function Welcome() {
  const t = useT();
  const nav = useNavigate();
  const { acknowledge, loadDemo } = useCycleStore();
  const translated = useIsTranslated();
  const demo = (kind: "maria" | "delhi") => { acknowledge(); loadDemo(kind, new Date()); nav("/"); };
  return (
    <div className="space-y-4">
      <HeroCard>
        <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">{t("welcome.title")}</h1>
        <p className="mt-2 text-base sm:text-lg">{t("welcome.body")}</p>
      </HeroCard>
      <p data-testid="short-notice" className="rounded-2xl border border-line bg-panel p-4 font-semibold">{t("welcome.short_notice")}</p>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button onClick={() => demo("maria")}>{t("welcome.demo_maria")}</Button>
        <Button variant="secondary" onClick={() => demo("delhi")}>{t("welcome.demo_delhi")}</Button>
        <Button variant="secondary" onClick={() => { acknowledge(); nav("/setup"); }}>{t("welcome.understand")}</Button>
      </div>
      <p className="text-mute">{t("welcome.privacy")}</p>
      <Card className="border-teal/40 bg-panel">
        <h2 className="mb-1 font-bold">{t("disclaimer.title")}</h2>
        <p>{t("disclaimer.text")}</p>
        {translated && <p lang="en" className="mt-2 border-t pt-2">{tEn("disclaimer.text")}</p>}
      </Card>
    </div>
  );
}
