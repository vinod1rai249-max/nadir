import { useT } from "../i18n/i18n";
import { useCycleStore } from "../stores/cycle";
import { Card } from "./ui";

const LEVELS = ["low", "some", "a_lot"] as const;

export function ManualFlu() {
  const t = useT();
  const { manualFluLevel, setCycle } = useCycleStore();
  return (
    <Card>
      <fieldset>
        <legend className="font-bold">{t("state.manual_prompt")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {LEVELS.map((l) => (
            <label key={l} className="flex items-center gap-2 rounded-xl border-2 border-ink bg-white px-3 py-2">
              <input type="radio" name="manual-flu" className="h-5 w-5" checked={manualFluLevel === l}
                onChange={() => setCycle({ manualFluLevel: l })} />
              {t(`state.manual_${l}`)}
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm text-mute">{t("state.manual_hint")}</p>
        <a href="https://www.naccho.org/membership/lhd-directory" target="_blank" rel="noreferrer" className="text-sm text-ink underline">
          {t("state.manual_link")}
        </a>
      </fieldset>
    </Card>
  );
}
