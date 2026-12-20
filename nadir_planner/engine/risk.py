"""Phase x community x weather -> Go / Care / Avoid per activity, with a reason for every point."""
from __future__ import annotations

from nadir_planner.data_sources.open_meteo import WeatherDay
from nadir_planner.engine.nadir import Phase
from nadir_planner.schemas.plan import Activity, CommunityLevel, Rating, Reason

ACTIVITIES: tuple[Activity, ...] = ("errands", "visits", "travel")
ICE_ACTIVITIES = {"errands", "travel"}
RANK = {"go": 0, "care": 1, "avoid": 2}
PHASE_KEY = {"nadir": "reason.nadir", "lower": "reason.lower",
             "infusion": "reason.infusion", "baseline": "reason.baseline"}


def is_icy(weather: WeatherDay | None, cfg: dict) -> bool:
    return bool(weather and weather.temp_min_c <= 0 and weather.precip_mm >= cfg["engine"]["icy_precip_mm"])


def is_freezing(weather: WeatherDay | None) -> bool:
    return bool(weather and weather.temp_min_c <= 0)


def _top_level(community: list[CommunityLevel]) -> CommunityLevel | None:
    with_data = [c for c in community if c.level is not None]
    return max(with_data, key=lambda c: c.level) if with_data else None


def exposure_points(
    phase: Phase, community: list[CommunityLevel], weather: WeatherDay | None, cfg: dict
) -> dict[str, int]:
    """Points behind a day's rating, split by factor. Used for the chart and the "why" shares."""
    eng = cfg["engine"]
    top = _top_level(community)
    phase_pts = eng["phase_points"][phase]
    comm_pts = eng["community_points"][top.level] if top else 0
    icy_pts = eng["icy_points"] if is_icy(weather, cfg) else 0
    return {
        "phase": phase_pts, "community": comm_pts, "icy": icy_pts, "total": phase_pts + comm_pts + icy_pts,
        "max": max(eng["phase_points"].values()) + max(eng["community_points"].values()) + eng["icy_points"],
    }


def rate_day(
    phase: Phase,
    cycle_day: int,
    community: list[CommunityLevel],
    weather: WeatherDay | None,
    cfg: dict,
    phase_source_id: str,
) -> tuple[dict[Activity, Rating], list[Reason]]:
    eng = cfg["engine"]
    reasons = [Reason(key=PHASE_KEY[phase], params={"cycle_day": cycle_day}, source_id=phase_source_id)]
    phase_pts = eng["phase_points"][phase]

    with_data = [c for c in community if c.level is not None]
    comm_pts = 0
    if with_data:
        top = max(with_data, key=lambda c: c.level)
        comm_pts = eng["community_points"][top.level]
        reasons.append(Reason(key="reason.community", source_id=top.source_id, params={
            "virus": top.virus, "level": top.level, "label_key": top.label_key, "region": top.region,
            "week_end": top.week_end.isoformat() if top.week_end else None, "set_by_user": top.set_by_user,
        }))
    elif community:
        reasons.append(Reason(key="reason.community_unavailable", source_id=community[0].source_id,
                              params={"region": community[0].region}))

    icy = is_icy(weather, cfg)
    if icy:
        reasons.append(Reason(key="reason.icy", source_id="open_meteo", params={
            "temp_min_c": weather.temp_min_c, "precip_mm": weather.precip_mm}))

    ratings: dict[Activity, Rating] = {}
    for act in ACTIVITIES:
        pts = phase_pts + comm_pts + (eng["icy_points"] if icy and act in ICE_ACTIVITIES else 0)
        th = eng["thresholds"][act]
        ratings[act] = "avoid" if pts >= th["avoid"] else "care" if pts >= th["care"] else "go"
    return ratings, reasons


def better_days(
    ratings_by_day: list[dict[Activity, Rating]], i: int, radius: int
) -> dict[Activity, int | None]:
    """Index of the nearest day within +-radius with a strictly better rating; ties go earlier."""
    out: dict[Activity, int | None] = {}
    for act in ACTIVITIES:
        here = RANK[ratings_by_day[i][act]]
        found = None
        if here > 0:
            for dist in range(1, radius + 1):
                for j in (i - dist, i + dist):
                    if 0 <= j < len(ratings_by_day) and RANK[ratings_by_day[j][act]] < here:
                        found = j
                        break
                if found is not None:
                    break
        out[act] = found
    return out
