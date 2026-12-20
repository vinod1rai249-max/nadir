import { useCycleStore } from "../stores/cycle";
import type { Lang } from "../dates";
import en from "./en.json";
import hi from "./hi.json";

type Dict = Record<string, string>;
const dicts: Record<Lang, Dict> = { en, hi };

export function translate(
  lang: Lang, key: string, params: Record<string, string | number> = {}, override?: Record<Lang, Dict>,
): string {
  const d = override ?? dicts;
  const raw = d[lang]?.[key] ?? d.en[key];
  if (raw === undefined) return key;
  return raw.replace(/\{(\w+)\}/g, (m, name) => (name in params ? String(params[name]) : m));
}

export type TFn = (key: string, params?: Record<string, string | number>) => string;

export function useT(): TFn {
  const lang = useCycleStore((s) => s.language);
  return (key, params) => translate(lang, key, params);
}

/** English text shown beneath Hindi on safety screens. */
export const tEn: TFn = (key, params) => translate("en", key, params);
