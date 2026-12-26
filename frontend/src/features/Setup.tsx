import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Calendar, ChevronDown, MapPin, ShieldCheck } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { api } from "../api";
import { BackLink } from "../components/BackLink";
import { CycleSnapshot } from "../components/CycleSnapshot";
import { FeverCardPreview } from "../components/FeverCardPreview";
import { addDays, isoToDmy, parseDmy, toIsoDate } from "../dates";
import { useT } from "../i18n/i18n";
import { editableFields, hasCycle, useCycleStore } from "../stores/cycle";

const REGIMENS = ["ac", "docetaxel", "paclitaxel", "other"];
const control = "block min-h-12 w-full rounded-xl border border-line bg-white px-4 font-body text-base text-text placeholder:text-text2/70";

interface FieldProps {
  id: string; label: string; error?: string; helper?: string; children: (describedBy: string | undefined) => ReactNode;
}

function Field({ id, label, error, helper, children }: FieldProps) {
  const ids = [helper ? `${id}-help` : null, error ? `${id}-err` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-text">{label}</label>
      {children(ids)}
      {helper && <p id={`${id}-help`} className="mt-1.5 text-sm text-text2">{helper}</p>}
      {error && <p id={`${id}-err`} role="alert" className="mt-1.5 text-sm font-semibold text-fever">{error}</p>}
    </div>
  );
}

function Section({ id, title, step, children, first = false }: { id: string; title: string; step: string; children: ReactNode; first?: boolean }) {
  return (
    <section aria-labelledby={id} className={`space-y-5 ${first ? "" : "border-t border-line pt-8"}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={id} className="font-display text-lg font-bold text-text">{title}</h2>
        <span className="shrink-0 whitespace-nowrap font-mono text-xs text-text2">{step}</span>
      </div>
      {children}
    </section>
  );
}

export default function Setup() {
  const t = useT();
  const nav = useNavigate();
  const s = useCycleStore();
  const hasSaved = useCycleStore(hasCycle);
  const today = toIsoDate(new Date());
  const init = editableFields(s);
  const [showOverride, setShowOverride] = useState(init.overrideStart !== null);
  const regimens = useQuery({ queryKey: ["regimens"], queryFn: api.regimens, staleTime: Infinity });

  const schema = useMemo(() => z.object({
    regimenId: z.string().min(1, t("setup.err_required")),
    lastInfusion: z.string().min(1, t("setup.err_required")).superRefine((v, ctx) => {
      const iso = parseDmy(v);
      const msg = iso === null ? t("setup.err_date_format") : iso > today ? t("setup.err_future")
        : iso < addDays(today, -60) ? t("setup.err_old") : null;
      if (msg) ctx.addIssue({ code: "custom", message: msg });
    }),
    cycleLength: z.coerce.number({ invalid_type_error: t("setup.err_cycle") }).int().min(7, t("setup.err_cycle")).max(42, t("setup.err_cycle")),
    location: z.string().trim().min(1, t("setup.err_required")).max(100, t("setup.err_location")),
    overrideStart: z.coerce.number().int().nullable().optional(),
    overrideEnd: z.coerce.number().int().nullable().optional(),
    gcsf: z.boolean(),
    firstName: z.string().max(40, t("setup.err_name")),
    phone: z.string().max(30, t("setup.err_phone")),
  }).superRefine((v, ctx) => {
    if (!showOverride) return;
    const a = v.overrideStart, b = v.overrideEnd;
    if (!a || !b || a < 1 || a > b || b > v.cycleLength) {
      ctx.addIssue({ code: "custom", path: ["overrideEnd"], message: t("setup.err_override") });
    }
  }), [t, today, showOverride]);

  type Form = z.infer<typeof schema>;
  const { register, handleSubmit, watch, setFocus, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      regimenId: init.regimenId, lastInfusion: isoToDmy(init.lastInfusion), cycleLength: init.cycleLength, location: init.location,
      overrideStart: init.overrideStart, overrideEnd: init.overrideEnd, gcsf: init.gcsf, firstName: init.firstName, phone: init.phone,
    },
  });

  const onSubmit = (v: Form) => {
    s.setCycle({
      regimenId: v.regimenId, lastInfusion: parseDmy(v.lastInfusion) ?? "", cycleLength: Number(v.cycleLength), location: v.location.trim(),
      overrideStart: showOverride ? Number(v.overrideStart) : null, overrideEnd: showOverride ? Number(v.overrideEnd) : null,
      gcsf: v.gcsf, firstName: v.firstName.trim(), phone: v.phone.trim(),
      demo: null, demoEventDate: null, saved: null,
    });
    nav("/");
  };

  const live = watch();
  const cycleNum = live.cycleLength === undefined || String(live.cycleLength).trim() === "" ? null : Number(live.cycleLength);
  const num = (v: unknown) => (v === null || v === undefined || String(v).trim() === "" ? null : Number(v));

  return (
    <div className="ui-teal pt-8 font-body text-text">
      {hasSaved && <BackLink className="mb-5" />}
      <h1 className="font-display text-3xl font-bold leading-tight sm:text-[40px]">{t("settings.title")}: {t("setup.title")}</h1>
      <p className="mt-3 max-w-[660px] text-[17px] text-text2">{t("setup.intro")}</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-8 rounded-3xl border border-line bg-white p-5 sm:p-8 lg:col-span-7">
          <Section id="sec1" title={t("setup.sec1")} step={t("setup.step", { n: 1 })} first>
            <Field id="regimenId" label={t("setup.regimen")}>
              {() => (
                <div className="relative">
                  <select id="regimenId" className={`${control} appearance-none pr-11`} {...register("regimenId")}>
                    {REGIMENS.map((r) => <option key={r} value={r}>{t(`regimen.${r}`)}</option>)}
                  </select>
                  <ChevronDown aria-hidden size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-text2" />
                </div>
              )}
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="lastInfusion" label={t("setup.last_infusion")} helper={t("setup.date_helper")} error={errors.lastInfusion?.message}>
                {(d) => (
                  <div className="relative">
                    <Calendar aria-hidden size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text2" />
                    <input id="lastInfusion" type="text" inputMode="numeric" autoComplete="off" placeholder={t("setup.date_placeholder")}
                      aria-describedby={d} aria-invalid={!!errors.lastInfusion} className={`${control} pl-11 font-mono`} {...register("lastInfusion")} />
                  </div>
                )}
              </Field>
              <Field id="cycleLength" label={t("setup.cycle_length")} helper={t("setup.cycle_helper")} error={errors.cycleLength?.message}>
                {(d) => (
                  <div className="relative">
                    <input id="cycleLength" type="number" inputMode="numeric" aria-describedby={d} aria-invalid={!!errors.cycleLength}
                      className={`${control} pr-16 font-mono`} {...register("cycleLength")} />
                    <span aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-text2">{t("setup.days_suffix")}</span>
                  </div>
                )}
              </Field>
            </div>
          </Section>

          <Section id="sec2" title={t("setup.sec2")} step={t("setup.step", { n: 2 })}>
            <Field id="location" label={t("setup.location")} error={errors.location?.message}>
              {(d) => (
                <div className="relative">
                  <MapPin aria-hidden size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text2" />
                  <input id="location" type="text" placeholder={t("setup.location_hint")} aria-describedby={d} aria-invalid={!!errors.location}
                    className={`${control} pl-11`} {...register("location")} />
                </div>
              )}
            </Field>
            <p className="flex items-start gap-3 rounded-xl border border-line bg-panel p-4 text-sm text-text2">
              <ShieldCheck aria-hidden size={20} className="mt-0.5 shrink-0 text-teal" />
              <span>{t("setup.privacy_note")}</span>
            </p>
          </Section>

          <Section id="sec3" title={t("setup.sec3")} step={t("setup.optional")}>
            <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-text">
              <input type="checkbox" className="h-5 w-5 accent-teal" checked={showOverride} onChange={(e) => setShowOverride(e.target.checked)} />
              {t("setup.override_toggle")}
            </label>
            {showOverride && (
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="overrideStart" label={t("setup.override_start")}>
                  {() => <input id="overrideStart" type="number" inputMode="numeric" className={`${control} font-mono`} {...register("overrideStart")} />}
                </Field>
                <Field id="overrideEnd" label={t("setup.override_end")} error={errors.overrideEnd?.message}>
                  {(d) => <input id="overrideEnd" type="number" inputMode="numeric" aria-describedby={d} aria-invalid={!!errors.overrideEnd}
                    className={`${control} font-mono`} {...register("overrideEnd")} />}
                </Field>
              </div>
            )}
            <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-text">
              <input type="checkbox" className="h-5 w-5 accent-teal" {...register("gcsf")} />
              {t("setup.gcsf")}
            </label>
            <Field id="firstName" label={t("setup.first_name")} error={errors.firstName?.message}>
              {(d) => <input id="firstName" type="text" aria-describedby={d} aria-invalid={!!errors.firstName} className={control} {...register("firstName")} />}
            </Field>
            <Field id="phone" label={t("setup.phone")} error={errors.phone?.message}>
              {(d) => <input id="phone" type="tel" inputMode="tel" aria-describedby={d} aria-invalid={!!errors.phone} className={`${control} font-mono`} {...register("phone")} />}
            </Field>
            <p className="text-sm text-text2">{t("setup.assumes_schedule")} {t("setup.saved_on_device")}</p>
            <button type="submit" className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-teal px-6 font-body font-bold text-white hover:bg-teal/90 sm:w-auto">
              {t("setup.submit")}
            </button>
          </Section>
        </form>

        <aside className="space-y-6 lg:col-span-5">
          <CycleSnapshot
            regimenLabel={t(`regimen.${live.regimenId}`)}
            regimen={regimens.data?.find((r) => r.id === live.regimenId)}
            lastInfusionIso={parseDmy(live.lastInfusion ?? "")}
            cycleLength={cycleNum}
            overrideStart={showOverride ? num(live.overrideStart) : null}
            overrideEnd={showOverride ? num(live.overrideEnd) : null}
            language={s.language}
          />
          <FeverCardPreview name={live.firstName ?? ""} phone={live.phone ?? ""} onAddNumber={() => setFocus("phone")} />
        </aside>
      </div>

      <nav aria-label={t("settings.more")} className="space-y-2 pt-8">
        <h2 className="font-display font-bold">{t("settings.more")}</h2>
        <ul className="flex flex-wrap gap-2">
          {[["/sources", "nav.sources"], ["/print", "nav.print"], ["/fever", "fever.title"]].map(([to, key]) => (
            <li key={to}><Link to={to} className="inline-flex items-center rounded-full border border-line bg-white px-5 font-semibold">{t(key)}</Link></li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
