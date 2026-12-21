import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { useIsBeta, useT } from "../i18n/i18n";
import { LANGUAGES } from "../i18n/registry";
import { hasCycle, useCycleStore } from "../stores/cycle";
import { BottomNav } from "./BottomNav";
import { FeverButton } from "./FeverButton";
import { ShareDialog } from "./ShareDialog";

export function Shell() {
  const t = useT();
  const beta = useIsBeta();
  const { pathname } = useLocation();
  const { language, demo, setCycle, exitDemo } = useCycleStore();
  const cycle = useCycleStore(hasCycle);
  const [shareOpen, setShareOpen] = useState(false);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  // the bottom navigation is for the person's own plan: not on the welcome page or a caregiver's read-only view
  const showNav = cycle && pathname !== "/welcome" && pathname !== "/shared";
  return (
    <div className={`mx-auto flex min-h-screen max-w-3xl flex-col px-4 ${showNav ? "pb-44" : "pb-28"}`}>
      <header className="flex flex-wrap items-center justify-between gap-2 py-3">
        <Link to="/" className="inline-flex items-center gap-2 text-2xl font-extrabold">
          <span aria-hidden className="h-4 w-4 rounded-full bg-brand ring-2 ring-ink" />{t("app.name")}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={t("lang.label")}
            value={language}
            onChange={(e) => setCycle({ language: e.target.value })}
            className="rounded-full border-2 border-ink bg-white px-3 py-2 font-bold"
          >
            {LANGUAGES.map((l) => <option key={l.code} value={l.code} lang={l.code}>{l.name}</option>)}
          </select>
          {beta && <span className="rounded-full bg-brand-soft px-3 py-1 text-sm font-bold">{t("lang.beta")}</span>}
        </div>
      </header>
      {demo && (
        <p className="mb-2 flex items-center justify-between rounded-2xl bg-brand-soft px-4 py-2">
          <span className="font-bold">{t("common.demo_badge")}</span>
          <button className="btn-inline underline" onClick={exitDemo}>{t("common.exit_demo")}</button>
        </p>
      )}
      <main className="flex-1"><Outlet /></main>
      <FeverButton raised={showNav} />
      {showNav && <BottomNav onShare={() => setShareOpen(true)} />}
      <ShareDialog open={shareOpen} onOpenChange={setShareOpen} />
      <Toaster position="top-center" />
    </div>
  );
}
