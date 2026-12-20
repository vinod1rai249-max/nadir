import { Thermometer } from "lucide-react";
import { Link } from "react-router-dom";
import { useT } from "../i18n/i18n";

export function FeverButton({ raised = false }: { raised?: boolean }) {
  const t = useT();
  return (
    <Link
      to="/fever"
      data-fever-button
      className={`fixed right-4 z-30 inline-flex items-center gap-2 rounded-full bg-avoid px-5 py-3 font-bold text-white shadow-lg hover:bg-red-800 ${raised ? "bottom-24" : "bottom-4"}`}
    >
      <Thermometer aria-hidden size={20} />
      {t("fever.button")}
    </Link>
  );
}
