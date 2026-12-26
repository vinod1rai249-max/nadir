import { formatDay, addDays } from "../dates";
import { useT } from "../i18n/i18n";
import type { RegimenInfo } from "../types";

export interface SnapshotInput {
  regimenLabel: string;
  regimen: RegimenInfo | undefined;
  lastInfusionIso: string | null;
  cycleLength: number | null;
  overrideStart: number | null;
  overrideEnd: number | null;
  language: string;
}

/** Same rule as the engine (engine/nadir.py resolve_window): override wins, else clamp to days 1..length-1. */
export function snapshotWindow(
  r: RegimenInfo | undefined, len: number, o: [number | null, number | null],
): [number, number] | null {
  if (o[0] !== null && o[1] !== null && o[0] >= 1 && o[0] <= o[1] && o[1] <= len) return [o[0], o[1]];
  if (!r) return null;
  const s = Math.max(1, r.nadir_start_day), e = Math.min(r.nadir_end_day, len - 1);
  return s > e ? null : [s, e];
}

export function CycleSnapshot(p: SnapshotInput) {
  const t = useT();
  const len = p.cycleLength;
  const valid = len !== null && Number.isInteger(len) && len >= 7 && len <= 42;
  const win = valid ? snapshotWindow(p.regimen, len, [p.overrideStart, p.overrideEnd]) : null;
  const next = valid && p.lastInfusionIso ? formatDay(addDays(p.lastInfusionIso, len), p.language) : null;
  const pct = (n: number) => `${(n / (len ?? 1)) * 100}%`;

  return (
    <section aria-labelledby="snap-title" className="rounded-3xl border border-line bg-white p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 id="snap-title" className="font-display text-[22px] font-bold text-text">{t("snap.title")}</h2>
        {valid && (
          <span className="rounded-full bg-panel px-3 py-1 font-mono text-sm font-bold text-teal">{t("snap.pill", { n: len })}</span>
        )}
      </div>
      {valid && (
        <p className="mt-1 text-sm text-text2">{t("snap.subtitle", { regimen: p.regimenLabel, n: len })}</p>
      )}

      <div className="mt-5 rounded-xl border border-line bg-panel p-4">
        <p className="text-sm font-semibold text-text">{t("snap.window_title")}</p>
        {valid ? (
          <>
            <div
              role="img"
              aria-label={win ? t("snap.bar_label", { n: 0, start: win[0], end: win[1], len }) : undefined}
              className="relative mt-3 h-3 overflow-hidden rounded-full bg-track"
            >
              <span className="absolute inset-y-0 left-0 bg-teal" style={{ width: pct(1) }} />
              {win && <span className="absolute inset-y-0 bg-amber" style={{ left: pct(win[0]), width: pct(win[1] - win[0] + 1) }} />}
            </div>
            <div className="mt-2 flex flex-wrap items-start justify-between gap-x-3 font-mono text-xs text-text2">
              <span>{t("snap.day_infusion", { n: 0 })}</span>
              {win
                ? <span className="font-bold text-amber-ink">{t("snap.low_counts", { start: win[0], end: win[1] })}</span>
                : <span className="font-body">{t("snap.no_window")}</span>}
              <span>{t("snap.day_end", { n: len })}</span>
            </div>
          </>
        ) : (
          <div className="mt-3 h-3 rounded-full bg-track" />
        )}
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-3">
        <Tile label={t("snap.cycle_length")} value={valid ? t("snap.days_short", { n: len }) : "—"} />
        <Tile label={t("snap.next_infusion")} value={next ?? t("snap.set_date")} />
        <Tile label={t("snap.weather_sync")} value={t("snap.pending")} accent />
      </dl>
    </section>
  );
}

function Tile({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-xl border border-line bg-panel p-3">
      <dt className="text-xs text-text2">{label}</dt>
      <dd className={`mt-1 font-mono text-sm font-bold ${accent ? "text-teal" : "text-text"}`}>{value}</dd>
    </div>
  );
}
