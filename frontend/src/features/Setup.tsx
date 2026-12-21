import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button, Card } from "../components/ui";
import { addDays, toIsoDate } from "../dates";
import { useT } from "../i18n/i18n";
import { editableFields, useCycleStore } from "../stores/cycle";

const REGIMENS = ["ac", "docetaxel", "paclitaxel", "other"];

export default function Setup() {
  const t = useT();
  const nav = useNavigate();
  const s = useCycleStore();
  const today = toIsoDate(new Date());
  const init = editableFields(s);
  const [showOverride, setShowOverride] = useState(init.overrideStart !== null);

  const schema = useMemo(() => z.object({
    regimenId: z.string().min(1, t("setup.err_required")),
    lastInfusion: z.string().min(1, t("setup.err_required"))
      .refine((v) => v <= today, t("setup.err_future"))
      .refine((v) => v >= addDays(today, -60), t("setup.err_old")),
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
  const { register, handleSubmit, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      regimenId: init.regimenId, lastInfusion: init.lastInfusion, cycleLength: init.cycleLength, location: init.location,
      overrideStart: init.overrideStart, overrideEnd: init.overrideEnd, gcsf: init.gcsf, firstName: init.firstName, phone: init.phone,
    },
  });

  const onSubmit = (v: Form) => {
    s.setCycle({
      regimenId: v.regimenId, lastInfusion: v.lastInfusion, cycleLength: Number(v.cycleLength), location: v.location.trim(),
      overrideStart: showOverride ? Number(v.overrideStart) : null, overrideEnd: showOverride ? Number(v.overrideEnd) : null,
      gcsf: v.gcsf, firstName: v.firstName.trim(), phone: v.phone.trim(),
      demo: null, demoEventDate: null, saved: null,
    });
    nav("/");
  };

  const field = "mt-1 block w-full rounded-xl border-2 border-ink bg-white px-3 py-2";
  const err = (m?: string) => (m ? <p role="alert" className="mt-1 text-avoid">{m}</p> : null);
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <h1 className="text-3xl font-extrabold">{t("settings.title")}: {t("setup.title")}</h1>
      <Card className="space-y-4">
        <label className="block font-semibold">{t("setup.regimen")}
          <select className={field} {...register("regimenId")}>
            {REGIMENS.map((r) => <option key={r} value={r}>{t(`regimen.${r}`)}</option>)}
          </select>
        </label>
        <label className="block font-semibold">{t("setup.last_infusion")}
          <input type="date" max={today} className={field} {...register("lastInfusion")} />
          {err(errors.lastInfusion?.message)}
        </label>
        <label className="block font-semibold">{t("setup.cycle_length")}
          <input type="number" inputMode="numeric" className={field} {...register("cycleLength")} />
          {err(errors.cycleLength?.message)}
        </label>
        <label className="block font-semibold">{t("setup.location")}
          <input type="text" className={field} placeholder={t("setup.location_hint")} {...register("location")} />
          {err(errors.location?.message)}
        </label>
        <p className="text-sm text-mute">{t("setup.privacy_note")}</p>
        <label className="flex items-center gap-2">
          <input type="checkbox" className="h-5 w-5" checked={showOverride} onChange={(e) => setShowOverride(e.target.checked)} />
          {t("setup.override_toggle")}
        </label>
        {showOverride && (
          <div className="grid grid-cols-2 gap-3">
            <label className="block font-semibold">{t("setup.override_start")}
              <input type="number" inputMode="numeric" className={field} {...register("overrideStart")} />
            </label>
            <label className="block font-semibold">{t("setup.override_end")}
              <input type="number" inputMode="numeric" className={field} {...register("overrideEnd")} />
            </label>
            <div className="col-span-2">{err(errors.overrideEnd?.message)}</div>
          </div>
        )}
        <label className="flex items-center gap-2">
          <input type="checkbox" className="h-5 w-5" {...register("gcsf")} />
          {t("setup.gcsf")}
        </label>
        <label className="block font-semibold">{t("setup.first_name")}
          <input type="text" className={field} {...register("firstName")} />
          {err(errors.firstName?.message)}
        </label>
        <label className="block font-semibold">{t("setup.phone")}
          <input type="tel" inputMode="tel" className={field} {...register("phone")} />
          {err(errors.phone?.message)}
        </label>
      </Card>
      <p className="text-mute">{t("setup.assumes_schedule")} {t("setup.saved_on_device")}</p>
      <Button type="submit">{t("setup.submit")}</Button>
      <nav aria-label={t("settings.more")} className="space-y-2 pt-4">
        <h2 className="font-extrabold">{t("settings.more")}</h2>
        <ul className="flex flex-wrap gap-2">
          {[["/sources", "nav.sources"], ["/print", "nav.print"], ["/fever", "fever.title"]].map(([to, key]) => (
            <li key={to}><Link to={to} className="inline-flex items-center rounded-full border-2 border-ink bg-white px-5 font-bold">{t(key)}</Link></li>
          ))}
        </ul>
      </nav>
    </form>
  );
}
