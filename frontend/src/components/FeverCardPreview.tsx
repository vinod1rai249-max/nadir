import { Headset } from "lucide-react";
import { useT } from "../i18n/i18n";

export function FeverCardPreview({ name, phone, onAddNumber }: { name: string; phone: string; onAddNumber: () => void }) {
  const t = useT();
  return (
    <section aria-labelledby="preview-title" className="rounded-3xl border border-line bg-panel p-6">
      <div className="flex items-center gap-3">
        <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal text-white">
          <Headset size={22} />
        </span>
        <div>
          <h2 id="preview-title" className="font-display text-lg font-bold leading-tight text-text">{t("preview.title")}</h2>
          <p className="text-sm text-text2">{t("preview.subtitle")}</p>
        </div>
      </div>
      <dl className="mt-4 divide-y divide-line rounded-xl border border-line bg-white">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <dt className="text-sm text-text2">{t("preview.patient")}</dt>
          <dd className="text-sm font-semibold text-text">{name.trim() || t("preview.not_set")}</dd>
        </div>
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <dt className="text-sm text-text2">{t("preview.clinic")}</dt>
          <dd className="font-mono text-sm font-bold text-teal">
            {phone.trim() ? phone.trim() : (
              <button type="button" onClick={onAddNumber}
                className="min-h-11 font-mono font-bold text-teal underline-offset-2 hover:underline">
                {t("preview.add_number")}
              </button>
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
}
