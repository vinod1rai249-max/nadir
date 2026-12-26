import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { useT } from "../i18n/i18n";

export function BackLink({ to = "/", className = "" }: { to?: string; className?: string }) {
  const t = useT();
  return (
    <Link
      to={to}
      className={`group inline-flex print:hidden min-h-11 items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-5 font-body text-sm font-bold text-text shadow-sm transition hover:-translate-x-0.5 hover:border-teal hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal ${className}`}
    >
      <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-full bg-teal text-white transition group-hover:bg-teal/90">
        <ArrowLeft size={16} strokeWidth={2.5} className="transition group-hover:-translate-x-0.5" />
      </span>
      {t("common.back")}
    </Link>
  );
}
