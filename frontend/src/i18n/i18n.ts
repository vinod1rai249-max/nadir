import { useCycleStore } from "../stores/cycle";
import type { Lang } from "../dates";
import { DEFAULT_LANG, DICTS, isReviewed } from "./registry";

type Dict = Record<string, string>;
const dicts: Record<Lang, Dict> = DICTS;

export function translate(
  lang: Lang, key: string, params: Record<string, string | number> = {}, override?: Record<Lang, Dict>,
): string {
  const d = override ?? dicts;
  const raw = d[lang]?.[key] ?? d[DEFAULT_LANG][key];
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

/** True when the screen is showing a translation, so English safety text must also be shown. */
export function useIsTranslated(): boolean {
  return useCycleStore((s) => s.language) !== DEFAULT_LANG;
}

/** True for languages whose file is not marked reviewed (shows the beta badge). */
export function useIsBeta(): boolean {
  const lang = useCycleStore((s) => s.language);
  return !isReviewed(lang);
}
