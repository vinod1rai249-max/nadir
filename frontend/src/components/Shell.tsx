import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { useEffect } from "react";
import { useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";
import { FeverButton } from "./FeverButton";
import { Button } from "./ui";

export function Shell() {
  const t = useT();
  const readOnly = useLocation().pathname === "/shared";
  const { language, demo, setCycle, exitDemo } = useCycleStore();
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  const nav = "rounded px-2 py-2 underline-offset-4 hover:underline aria-[current=page]:font-bold";
  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 pb-24">
      <header className="flex flex-wrap items-center justify-between gap-2 py-3">
        <Link to="/" className="text-xl font-extrabold text-blue-900">{t("app.name")}</Link>
        <nav className="flex flex-wrap items-center gap-1" aria-label="Main">
          {!readOnly && <NavLink to="/" end className={nav}>{t("nav.home")}</NavLink>}
          {!readOnly && <NavLink to="/setup" className={nav}>{t("nav.setup")}</NavLink>}
          <NavLink to="/sources" className={nav}>{t("nav.sources")}</NavLink>
          <Button variant="secondary" onClick={() => setCycle({ language: language === "en" ? "hi" : "en" })}>
            {t("nav.language")}
          </Button>
        </nav>
      </header>
      {demo && (
        <p className="mb-2 flex items-center justify-between rounded bg-blue-100 px-3 py-2 text-blue-950">
          <span className="font-semibold">{t("common.demo_badge")}</span>
          <button className="btn-inline underline" onClick={exitDemo}>{t("common.exit_demo")}</button>
        </p>
      )}
      <main className="flex-1"><Outlet /></main>
      <FeverButton />
      <Toaster position="top-center" />
    </div>
  );
}
