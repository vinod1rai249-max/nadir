from datetime import date, timedelta
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

MAX_DAYS_SINCE_INFUSION = 60


class NadirOverride(BaseModel):
    start_day: int = Field(ge=1)
    end_day: int = Field(ge=1)


class PlanRequest(BaseModel):
    regimen_id: str = Field(min_length=1, max_length=40)
    last_infusion: date
    cycle_length_days: int = Field(ge=7, le=42)
    nadir_override: NadirOverride | None = None
    location: str = Field(min_length=1, max_length=100)
    start_date: date
    gcsf: bool = False
    manual_flu_level: Literal["low", "some", "a_lot"] | None = None

    @field_validator("location")
    @classmethod
    def _strip_location(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("location must not be blank")
        return v

    @model_validator(mode="after")
    def _check_dates_and_override(self):
        if self.last_infusion > self.start_date:
            raise ValueError("last_infusion must be on or before start_date")
        if self.start_date - self.last_infusion > timedelta(days=MAX_DAYS_SINCE_INFUSION):
            raise ValueError("last_infusion must be within 60 days of start_date")
        o = self.nadir_override
        if o and not (1 <= o.start_day <= o.end_day <= self.cycle_length_days):
            raise ValueError("nadir_override must satisfy 1 <= start <= end <= cycle_length_days")
        return self
