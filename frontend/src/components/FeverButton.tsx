import { Thermometer } from "lucide-react";
import { Link } from "react-router-dom";
import { useT } from "../i18n/i18n";

export function FeverButton() {
  const t = useT();
  return (
    <Link
      to="/fever"
      data-fever-button
      className="fixed bottom-4 right-4 z-20 inline-flex items-center gap-2 rounded-full bg-red-700 px-5 py-3 font-bold text-white shadow-lg hover:bg-red-800"
    >
      <Thermometer aria-hidden size={20} />
      {t("fever.button")}
    </Link>
  );
}
