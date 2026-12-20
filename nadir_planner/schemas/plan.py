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


class DayPlan(BaseModel):
    date: date
    cycle_day: int
    phase: Literal["infusion", "baseline", "lower", "nadir"]
    weather: DayWeather | None = None
    ratings: dict[Activity, Rating]
    reasons: list[Reason]
    better_day: dict[Activity, date | None]
