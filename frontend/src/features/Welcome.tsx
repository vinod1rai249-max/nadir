import { useNavigate } from "react-router-dom";
import { Button, Card } from "../components/ui";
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
      <h1 className="text-3xl font-extrabold">{t("welcome.title")}</h1>
      <p>{t("welcome.body")}</p>
      <Card className="border-blue-800">
        <h2 className="mb-1 font-bold">{t("disclaimer.title")}</h2>
        <p>{t("disclaimer.text")}</p>
        {translated && <p lang="en" className="mt-2 border-t pt-2">{tEn("disclaimer.text")}</p>}
      </Card>
      <p className="text-slate-700">{t("welcome.privacy")}</p>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button onClick={() => { acknowledge(); nav("/setup"); }}>{t("welcome.understand")}</Button>
        <Button variant="secondary" onClick={() => demo("maria")}>{t("welcome.demo_maria")}</Button>
        <Button variant="secondary" onClick={() => demo("delhi")}>{t("welcome.demo_delhi")}</Button>
      </div>
    </div>
  );
}
