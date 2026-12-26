import { BookOpen, CalendarDays, House, Settings, Share2 } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useT } from "../i18n/i18n";

const item = "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1 text-xs font-bold text-text";
const active = "aria-[current=page]:bg-teal aria-[current=page]:text-white";

export function BottomNav({ onShare, canShare = true }: { onShare: () => void; canShare?: boolean }) {
  const t = useT();
  return (
    <nav aria-label={t("nav.main")} className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 px-3 pb-2 pt-2 backdrop-blur">
      <div className="mx-auto flex max-w-3xl gap-1">
        <NavLink to="/" end className={`${item} ${active}`}><House aria-hidden size={22} />{t("nav.today")}</NavLink>
        <NavLink to="/calendar" className={`${item} ${active}`}><CalendarDays aria-hidden size={22} />{t("nav.calendar")}</NavLink>
        {canShare && <button type="button" onClick={onShare} className={item}><Share2 aria-hidden size={22} />{t("nav.share_short")}</button>}
        <NavLink to="/sources" className={`${item} ${active}`}><BookOpen aria-hidden size={22} />{t("nav.sources")}</NavLink>
        <NavLink to="/setup" className={`${item} ${active}`}><Settings aria-hidden size={22} />{t("nav.settings")}</NavLink>
      </div>
    </nav>
  );
}
