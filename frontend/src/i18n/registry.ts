// The language list is discovered from the JSON files in this folder: drop in xx.json (with the
// meta.* keys) and it appears in the dropdown. A language is "reviewed" only when its file says so.
type Dict = Record<string, string>;

const modules = import.meta.glob<Dict>("./*.json", { eager: true, import: "default" });

export const DICTS: Record<string, Dict> = Object.fromEntries(
  Object.entries(modules).map(([path, dict]) => [path.replace(/^\.\/(.+)\.json$/, "$1"), dict]),
);

export interface LanguageInfo { code: string; name: string; locale: string; reviewed: boolean }

export const DEFAULT_LANG = "en";

export const LANGUAGES: LanguageInfo[] = Object.entries(DICTS)
  .map(([code, d]) => ({
    code,
    name: d["meta.name"] ?? code,
    locale: d["meta.locale"] ?? "en-US",
    reviewed: d["meta.reviewed"] === "true",
  }))
  .sort((a, b) => (a.code === DEFAULT_LANG ? -1 : b.code === DEFAULT_LANG ? 1 : a.code.localeCompare(b.code)));

export const isLang = (code: unknown): code is string => typeof code === "string" && code in DICTS;

export const localeFor = (code: string): string => LANGUAGES.find((l) => l.code === code)?.locale ?? "en-US";

export const isReviewed = (code: string): boolean => LANGUAGES.find((l) => l.code === code)?.reviewed ?? false;
