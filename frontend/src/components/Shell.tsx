import { useEffect, useState } from "react";
import { Snowflake, ShieldCheck } from "lucide-react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { useIsBeta, useT } from "../i18n/i18n";
import { hasCycle, useCycleStore } from "../stores/cycle";
import { BottomNav } from "./BottomNav";
import { FeverButton } from "./FeverButton";
import { LanguageMenu } from "./LanguageMenu";
import { ShareDialog } from "./ShareDialog";

export function Shell() {
  const t = useT();
  const beta = useIsBeta();
  const { pathname } = useLocation();
  const { language, demo, exitDemo } = useCycleStore();
  const cycle = useCycleStore(hasCycle);
  const [shareOpen, setShareOpen] = useState(false);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  // the bottom navigation is for the person's own plan: not on the welcome page or a caregiver's read-only view
  const showNav = pathname !== "/welcome" && pathname !== "/shared" && (cycle || pathname === "/sources" || pathname === "/fever");
  return (
    <div className={`mx-auto flex min-h-screen flex-col px-4 ${pathname === "/setup" ? "max-w-[1152px]" : "max-w-3xl"} ${showNav ? "pb-44" : "pb-28"}`}>
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line py-3 font-body sm:min-h-[70px]">
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/" className="inline-flex items-center gap-2 font-display text-[22px] font-bold text-text">
            <span aria-hidden className="h-7 w-7 rounded-full border-2 border-teal bg-amber" />{t("app.name")}
          </Link>
          <span className="hidden items-center gap-1.5 rounded-full bg-panel px-3 py-1.5 text-sm text-text2 md:inline-flex">
            <Snowflake aria-hidden size={16} />{t("header.tagline")}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-panel px-3 py-1.5 text-sm text-text2">
            <ShieldCheck aria-hidden size={16} className="shrink-0" />
            <span className="hidden sm:inline">{t("header.saved_pill")}</span>
            <span className="sr-only sm:hidden">{t("header.saved_pill")}</span>
          </span>
          <LanguageMenu />
          {beta && <span className="rounded-full bg-brand-soft px-3 py-1 text-sm font-bold">{t("lang.beta")}</span>}
        </div>
      </header>
      {demo && (
        <p className="mb-2 flex items-center justify-between rounded-2xl bg-brand-soft px-4 py-2">
          <span className="font-bold">{t("common.demo_badge")}</span>
          <button className="btn-inline underline" onClick={exitDemo}>{t("common.exit_demo")}</button>
        </p>
      )}
      <main className="flex-1 pt-6"><Outlet /></main>
      <FeverButton raised={showNav} />
      {showNav && <BottomNav onShare={() => setShareOpen(true)} canShare={cycle} />}
      <ShareDialog open={shareOpen} onOpenChange={setShareOpen} />
      <Toaster position="top-center" />
    </div>
  );
}
