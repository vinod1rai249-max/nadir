"""Pydantic models shared by the engine, service and API."""
from __future__ import annotations

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field

Activity = Literal["errands", "visits", "travel"]
Rating = Literal["go", "care", "avoid"]
Virus = Literal["covid", "flu_a", "rsv", "flu"]


class Reason(BaseModel):
    key: str
    params: dict = Field(default_factory=dict)
    source_id: str


class CommunityLevel(BaseModel):
    virus: Virus
    level: int | None = None  # 0 Very Low .. 4 Very High; None = no usable data
    label_key: str
    region: str
    week_end: date | None = None
    source_id: str
    stale: bool = False
    site_count: int | None = None
    set_by_user: bool = False


class DayWeather(BaseModel):
    temp_min_c: float
    temp_max_c: float
    precip_mm: float
    freezing: bool
    icy: bool


class Exposure(BaseModel):
    """Display score behind a rating: points per factor. Not a probability of infection."""

    phase: int
    community: int
    icy: int
    total: int
    max: int


class DayPlan(BaseModel):
    date: date
    cycle_day: int
    phase: Literal["infusion", "baseline", "lower", "nadir"]
    weather: DayWeather | None = None
    ratings: dict[Activity, Rating]
    reasons: list[Reason]
    better_day: dict[Activity, date | None]
    precautions: dict[Activity, list[Reason]] = Field(default_factory=dict)
    exposure: Exposure


DISCLAIMER = (
    "Nadir is a planning and education tool. It is not medical advice and does not diagnose, treat or "
    "predict your blood counts. Low-immunity days are estimated from typical patterns and may differ for you. "
    "Always follow your oncology care team's instructions. If you have a temperature of 100.4°F (38°C) or "
    "higher, or feel unwell, call your care team right away. In an emergency, call your local emergency number."
)


class LocationOut(BaseModel):
    name: str
    admin1: str | None = None
    country_code: str
    country: str | None = None
    lat: float
    lon: float
    timezone: str


class NadirWindow(BaseModel):
    start_date: date
    end_date: date
    source_id: str


class FeedFreshness(BaseModel):
    fetched_at: str | None = None
    from_cache: bool
    stale: bool


class CycleStrip(BaseModel):
    """Phase of every day of one cycle (day 0 = infusion), plus today's position."""

    length: int
    day: int
    phases: list[Literal["infusion", "baseline", "lower", "nadir"]]


class PlanResponse(BaseModel):
    location: LocationOut
    nadir_window: NadirWindow | None = None
    community: list[CommunityLevel]
    days: list[DayPlan]
    cycle: CycleStrip
    notes: list[str] = Field(default_factory=list)
    data_freshness: dict[str, FeedFreshness]
    disclaimer: str = DISCLAIMER


class RegimenOut(BaseModel):
    id: str
    label_key: str
    default_cycle_length_days: int
    nadir_start_day: int
    nadir_end_day: int
    source_id: str


class SourceOut(BaseModel):
    id: str
    title: str
    url: str
    accessed: str
    used_for: str
