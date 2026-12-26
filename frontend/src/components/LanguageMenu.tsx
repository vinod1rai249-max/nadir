import { Check, ChevronDown, Languages } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useT } from "../i18n/i18n";
import { LANGUAGES } from "../i18n/registry";
import { useCycleStore } from "../stores/cycle";

export function LanguageMenu() {
  const t = useT();
  const language = useCycleStore((s) => s.language);
  const setCycle = useCycleStore((s) => s.setCycle);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const current = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0];

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);

  useEffect(() => {
    if (open) root.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }, [open]);

  const items = () => Array.from(root.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? []);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { setOpen(false); button.current?.focus(); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const list = items();
    const i = list.indexOf(document.activeElement as HTMLElement);
    const next = e.key === "Home" ? 0 : e.key === "End" ? list.length - 1
      : (i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length;
    list[next]?.focus();
  };

  return (
    <div ref={root} className="relative" onKeyDown={onKey}>
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`${t("lang.label")}: ${current.name}`}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-4 font-body text-sm font-semibold text-text hover:bg-panel"
      >
        <Languages aria-hidden size={18} />
        <span lang={current.code}>{current.name}</span>
        <ChevronDown aria-hidden size={16} className={open ? "rotate-180" : ""} />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={t("lang.label")}
          className="absolute right-0 top-full z-40 mt-2 w-48 rounded-xl border border-line bg-white p-1 shadow-lg"
        >
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              role="menuitemradio"
              aria-checked={l.code === language}
              lang={l.code}
              onClick={() => { setCycle({ language: l.code }); setOpen(false); button.current?.focus(); }}
              className="flex min-h-11 w-full items-center justify-between rounded-lg px-3 text-left font-body text-sm font-semibold text-text hover:bg-panel"
            >
              {l.name}
              {l.code === language && <Check aria-hidden size={18} className="text-teal" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
