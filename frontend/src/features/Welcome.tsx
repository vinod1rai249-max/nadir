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
        <h1 className="text-4xl font-extrabold leading-tight">{t("welcome.title")}</h1>
        <p className="mt-3 text-lg">{t("welcome.body")}</p>
      </HeroCard>
      <Card className="border-2 border-ink">
        <h2 className="mb-1 font-bold">{t("disclaimer.title")}</h2>
        <p>{t("disclaimer.text")}</p>
        {translated && <p lang="en" className="mt-2 border-t pt-2">{tEn("disclaimer.text")}</p>}
      </Card>
      <p className="text-mute">{t("welcome.privacy")}</p>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button onClick={() => { acknowledge(); nav("/setup"); }}>{t("welcome.understand")}</Button>
        <Button variant="secondary" onClick={() => demo("maria")}>{t("welcome.demo_maria")}</Button>
        <Button variant="secondary" onClick={() => demo("delhi")}>{t("welcome.demo_delhi")}</Button>
      </div>
    </div>
  );
}
