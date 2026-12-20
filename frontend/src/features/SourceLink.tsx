import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { useT } from "../i18n/i18n";

export function useSources() {
  return useQuery({ queryKey: ["sources"], queryFn: api.sources, staleTime: Infinity });
}

export function SourceName({ id }: { id: string }) {
  const { data } = useSources();
  return <>{data?.find((x) => x.id === id)?.title ?? id}</>;
}

export function SourceLink({ id }: { id: string }) {
  const t = useT();
  const { data } = useSources();
  const s = data?.find((x) => x.id === id);
  if (!s) return null;
  return s.url ? (
    <a href={s.url} target="_blank" rel="noreferrer" className="btn-inline text-sm text-blue-800 underline">
      {t("day.source")}: {s.title}
    </a>
  ) : (
    <span className="text-sm text-slate-700">{t("day.source")}: {s.title}</span>
  );
}
