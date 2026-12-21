import { Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { Card } from "../components/ui";
import { feverThreshold } from "../format";
import { tEn, useIsTranslated, useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";

export default function FeverPlan() {
  const t = useT();
  const { phone, units } = useCycleStore();
  const translated = useIsTranslated();
  const threshold = feverThreshold(units);
  const tel = phone.replace(/[^\d+]/g, "");
  return (
    <div className="space-y-4">
      <Link to="/" className="inline-flex items-center underline">← {t("common.back")}</Link>
      <h1 className="text-2xl font-extrabold text-avoid">{t("fever.title")}</h1>
      <Card className="border-4 border-avoid">
        <p className="text-lg font-bold">{t("fever.rule", { threshold })}</p>
        <p className="mt-2 text-xl font-extrabold">{t("fever.call_now")}</p>
        {translated && (
          <div lang="en" className="mt-3 border-t pt-3">
            <p className="font-bold">{tEn("fever.rule", { threshold })}</p>
            <p className="font-extrabold">{tEn("fever.call_now")}</p>
          </div>
        )}
      </Card>
      <Card>
        <h2 className="font-bold">{t("fever.saved_number")}</h2>
        {tel ? (
          <a href={`tel:${tel}`} className="mt-2 inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-3 text-lg font-bold text-white">
            <Phone aria-hidden size={20} />{t("fever.call", { phone })}
          </a>
        ) : <p className="mt-1">{t("fever.no_number")}</p>}
      </Card>
      <Card>
        <h2 className="mb-1 font-bold">{t("fever.have_ready")}</h2>
        <ul className="list-disc pl-5"><li>{t("fever.ready_1")}</li><li>{t("fever.ready_2")}</li><li>{t("fever.ready_3")}</li></ul>
      </Card>
      <p>{t("fever.emergency")}</p>
      {translated && <p lang="en">{tEn("fever.emergency")}</p>}
    </div>
  );
}
