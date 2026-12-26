import { Thermometer } from "lucide-react";
import { Link } from "react-router-dom";
import { useT } from "../i18n/i18n";

export function FeverButton({ raised = false }: { raised?: boolean }) {
  const t = useT();
  return (
    <Link
      to="/fever"
      data-fever-button
      className={`fixed right-6 z-30 inline-flex h-11 items-center gap-2 rounded-full bg-fever px-5 font-body font-bold text-white shadow-lg hover:bg-red-800 ${raised ? "bottom-24" : "bottom-6"}`}
    >
      <Thermometer aria-hidden size={18} />
      {t("fever.button")}
    </Link>
  );
}
