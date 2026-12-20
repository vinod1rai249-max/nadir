import { useT } from "../i18n/i18n";
import type { Rating } from "../types";
import { Card, RatingBadge } from "./ui";

export function Legend() {
  const t = useT();
  return (
    <Card>
      <h2 className="mb-2 font-bold">{t("legend.title")}</h2>
      <ul className="flex flex-wrap gap-2">
        {(["go", "care", "avoid"] as Rating[]).map((r) => (
          <li key={r}><RatingBadge rating={r} /></li>
        ))}
      </ul>
      <ul className="mt-3 grid grid-cols-2 gap-1 text-sm">
        {["infusion", "baseline", "lower", "nadir"].map((p) => (
          <li key={p}>{t(`phase.${p}`)}</li>
        ))}
      </ul>
    </Card>
  );
}
