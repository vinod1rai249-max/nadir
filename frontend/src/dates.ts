import { localeFor } from "./i18n/registry";

/** A language code that has a json file in src/i18n/. */
export type Lang = string;

const pad = (n: number) => String(n).padStart(2, "0");

/** Local calendar date as YYYY-MM-DD (never UTC-shifted). */
export function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parse(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(iso: string, n: number): string {
  const d = parse(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

const locale = (l: Lang) => localeFor(l);

export function formatDay(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(locale(lang), { month: "short", day: "numeric", timeZone: "UTC" }).format(parse(iso));
}

export function formatWeekday(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(locale(lang), { weekday: "short", timeZone: "UTC" }).format(parse(iso));
}

export function formatLong(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(locale(lang), {
    weekday: "long", month: "long", day: "numeric", timeZone: "UTC",
  }).format(parse(iso));
}

/** Day of the month (1-31) for a YYYY-MM-DD string, without time-zone shifts. */
export const dayOfMonth = (iso: string): number => Number(iso.slice(8, 10));
