"""Community virus levels from CDC site readings or WHO FluNet weeks. Pure functions."""
from __future__ import annotations

from bisect import bisect_left
from datetime import date
from statistics import median

from nadir_planner.config.settings import load_config
from nadir_planner.data_sources.cdc_wastewater import SiteReading
from nadir_planner.data_sources.who_flunet import FluWeek
from nadir_planner.schemas.plan import CommunityLevel

US_VIRUSES = ("covid", "flu_a", "rsv")
MANUAL_LEVELS = {"low": 1, "some": 2, "a_lot": 3}
FLU_VIRUSES = {"flu_a", "flu"}


def _missing(virus, region: str, source_id: str) -> CommunityLevel:
    return CommunityLevel(virus=virus, level=None, label_key="level.no_data", region=region,
                          source_id=source_id, stale=True)


def _is_fresh(week_end: date, start_date: date, stale_days: int) -> bool:
    return (start_date - week_end).days <= stale_days


def us_levels(
    readings: list[SiteReading], state: str, start_date: date, cutoffs: dict, stale_days: int
) -> list[CommunityLevel]:
    out = []
    for virus in US_VIRUSES:
        rows = [r for r in readings if r.pathogen == virus]
        if not rows:
            out.append(_missing(virus, state, "cdc_wastewater"))
            continue
        latest = max(r.week_end for r in rows)
        if not _is_fresh(latest, start_date, stale_days):
            out.append(_missing(virus, state, "cdc_wastewater"))
            continue
        vals = [r.site_wval for r in rows if r.week_end == latest]
        level = bisect_left(cutoffs[virus], median(vals))  # bounds are inclusive upper limits
        out.append(CommunityLevel(virus=virus, level=level, label_key=f"level.{level}", region=state,
                                  week_end=latest, source_id="cdc_wastewater", site_count=len(vals)))
    return out


def _percentile(sorted_vals: list[float], pct: float) -> float:
    k = (len(sorted_vals) - 1) * pct / 100
    lo = int(k)
    hi = min(lo + 1, len(sorted_vals) - 1)
    return sorted_vals[lo] + (sorted_vals[hi] - sorted_vals[lo]) * (k - lo)


def who_level(
    weeks: list[FluWeek], country_name: str, start_date: date, stale_days: int, cfg: dict | None = None
) -> CommunityLevel:
    p = (cfg or load_config())["who_levels"]
    usable = sorted((w for w in weeks if w.spec_processed > 0), key=lambda w: w.week_end)
    if not usable or not _is_fresh(usable[-1].week_end, start_date, stale_days):
        return _missing("flu", country_name, "who_flunet")
    latest = usable[-1]
    history = [w.inf_all / w.spec_processed * 100 for w in usable[:-1]][-p["history_weeks"]:]
    if len(history) < p["min_history_weeks"]:
        return _missing("flu", country_name, "who_flunet")
    current = latest.inf_all / latest.spec_processed * 100
    hist = sorted(history)
    if current <= _percentile(hist, p["low_max_percentile"]):
        level = 1
    elif current <= _percentile(hist, p["moderate_max_percentile"]):
        level = 2
    else:
        level = 3
    return CommunityLevel(virus="flu", level=level, label_key=f"level.{level}", region=country_name,
                          week_end=latest.week_end, source_id="who_flunet")


def apply_manual(levels: list[CommunityLevel], manual: str | None) -> list[CommunityLevel]:
    """Use the person's own flu level only where feed data is missing; never overrides data."""
    if manual not in MANUAL_LEVELS:
        return levels
    n = MANUAL_LEVELS[manual]
    return [
        c.model_copy(update={"level": n, "label_key": f"level.{n}", "week_end": None, "stale": False,
                             "set_by_user": True, "source_id": "user_setting"})
        if c.level is None and c.virus in FLU_VIRUSES else c
        for c in levels
    ]
