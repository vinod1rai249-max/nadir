"""Compose the 14 DayPlans from engine pieces. Pure: no I/O, takes start_date as input."""
from __future__ import annotations

from datetime import date, timedelta

from nadir_planner.data_sources.open_meteo import WeatherDay
from nadir_planner.engine.guidance import precautions
from nadir_planner.engine.nadir import LOOKAHEAD_DAYS, cycle_day, phase_for_day
from nadir_planner.engine.risk import better_days, exposure_points, is_freezing, is_icy, rate_day
from nadir_planner.schemas.plan import CommunityLevel, DayPlan, DayWeather, Exposure


def build_days(
    start_date: date,
    last_infusion: date,
    cycle_length: int,
    window: tuple[int, int],
    community: list[CommunityLevel],
    weather_by_date: dict[date, WeatherDay],
    cfg: dict,
    phase_source_id: str,
    guidance: dict | None = None,
) -> list[DayPlan]:
    eng = cfg["engine"]
    rows = []
    for i in range(LOOKAHEAD_DAYS):
        d = start_date + timedelta(days=i)
        cd = cycle_day(last_infusion, d, cycle_length)
        phase = phase_for_day(cd, window, cycle_length, eng["shoulder_days"])
        wx = weather_by_date.get(d)
        ratings, reasons = rate_day(phase, cd, community, wx, cfg, phase_source_id)
        rows.append((d, cd, phase, wx, ratings, reasons))
    ratings_all = [r[4] for r in rows]
    days = []
    for i, (d, cd, phase, wx, ratings, reasons) in enumerate(rows):
        better = better_days(ratings_all, i, eng["better_day_radius"])
        days.append(DayPlan(
            date=d, cycle_day=cd, phase=phase, ratings=ratings, reasons=reasons,
            exposure=Exposure(**exposure_points(phase, community, wx, cfg)),
            weather=DayWeather(temp_min_c=wx.temp_min_c, temp_max_c=wx.temp_max_c, precip_mm=wx.precip_mm,
                               freezing=is_freezing(wx), icy=is_icy(wx, cfg)) if wx else None,
            precautions={a: precautions(a, r, guidance) for a, r in ratings.items()} if guidance else {},
            better_day={a: (start_date + timedelta(days=j) if j is not None else None) for a, j in better.items()},
        ))
    return days
