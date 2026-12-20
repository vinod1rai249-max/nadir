"""Glue: geocode -> feeds -> engine -> PlanResponse. The cycle is never stored or logged."""
from __future__ import annotations

from collections.abc import Callable
from datetime import datetime

from nadir_planner.api.dependencies import Clients
from nadir_planner.api.models.request_models import PlanRequest
from nadir_planner.config.settings import Regimen, load_guidance
from nadir_planner.engine.calendar import build_days
from nadir_planner.engine.community import apply_manual, us_levels, who_level
from nadir_planner.engine.nadir import (
    WindowDoesNotFit,
    cycle_day,
    nadir_window_dates,
    phase_for_day,
    resolve_window,
)
from nadir_planner.schemas.plan import (
    CommunityLevel,
    CycleStrip,
    FeedFreshness,
    LocationOut,
    NadirWindow,
    PlanResponse,
)


class LocationNotFoundError(Exception):
    pass


class PlanInputError(Exception):
    def __init__(self, code: str):
        self.code = code


def _fresh(res) -> FeedFreshness:
    return FeedFreshness(fetched_at=res.fetched_at.isoformat() if res.fetched_at else None,
                         from_cache=res.from_cache, stale=res.stale)


class PlanService:
    def __init__(self, clients: Clients, cfg: dict, regimens: dict[str, Regimen], clock: Callable[[], datetime]):
        self.clients, self.cfg, self.regimens, self.clock = clients, cfg, regimens, clock
        self.last_fetch: dict[str, str | None] = {}

    def build(self, req: PlanRequest) -> PlanResponse:
        regimen = self.regimens.get(req.regimen_id)
        if regimen is None:
            raise PlanInputError("unknown_regimen")
        if abs((req.start_date - self.clock().date()).days) > 1:
            raise PlanInputError("start_date_out_of_range")

        override = (req.nadir_override.start_day, req.nadir_override.end_day) if req.nadir_override else None
        try:
            window = resolve_window(regimen, override, req.cycle_length_days)
        except WindowDoesNotFit:
            raise PlanInputError("regimen_window_exceeds_cycle") from None

        loc = self.clients.meteo.geocode(req.location)
        if loc is None:
            raise LocationNotFoundError
        weather, wx_res = self.clients.meteo.forecast_result(loc)
        freshness = {"open_meteo": _fresh(wx_res)}

        stale_days = self.cfg["engine"]["stale_days"]
        if loc.country_code == "US" and loc.admin1:
            readings, res = self.clients.cdc.state_readings(loc.admin1)
            community = us_levels(readings, loc.admin1, req.start_date,
                                  self.cfg["cdc_cutoffs"], stale_days)
            freshness["cdc_wastewater"] = _fresh(res)
        else:
            weeks, res = self.clients.flunet.country_weeks(loc.country_code)
            community = [who_level(weeks, loc.country or loc.country_code, req.start_date, stale_days)]
            freshness["who_flunet"] = _fresh(res)
        if res.stale:
            community = [c.model_copy(update={"stale": True}) if c.level is not None else c for c in community]
        community = apply_manual(community, req.manual_flu_level)

        source_id = "care_team" if override else regimen.source_id
        days = build_days(req.start_date, req.last_infusion, req.cycle_length_days, window, community,
                          {w.date: w for w in weather}, self.cfg, source_id, load_guidance())
        dates = nadir_window_dates(req.last_infusion, req.start_date, window, req.cycle_length_days)

        notes = []
        if req.gcsf:
            notes.append("gcsf_note")
        if any(f.stale for f in freshness.values()):
            notes.append("stale_data")
        if any(c.set_by_user for c in community):
            notes.append("manual_level_used")
        for name, f in freshness.items():
            self.last_fetch[name] = f.fetched_at
        return PlanResponse(
            location=LocationOut(**loc.model_dump()),
            nadir_window=NadirWindow(start_date=dates[0], end_date=dates[1], source_id=source_id) if dates else None,
            community=community, days=days, notes=notes, data_freshness=freshness,
            cycle=CycleStrip(
                length=req.cycle_length_days,
                day=cycle_day(req.last_infusion, req.start_date, req.cycle_length_days),
                phases=[phase_for_day(d, window, req.cycle_length_days, self.cfg["engine"]["shoulder_days"])
                        for d in range(req.cycle_length_days)],
            ),
        )


__all__ = ["CommunityLevel", "LocationNotFoundError", "PlanInputError", "PlanService"]
