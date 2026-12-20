"""Cycle position and immunity phase per day. Pure functions, no I/O."""
from __future__ import annotations

from datetime import date, timedelta
from typing import Literal

from nadir_planner.config.settings import Regimen

Phase = Literal["infusion", "baseline", "lower", "nadir"]
LOOKAHEAD_DAYS = 14


def cycle_day(last_infusion: date, d: date, cycle_length: int) -> int:
    """Day 0 is the infusion day; assumes future infusions stay on schedule."""
    return (d - last_infusion).days % cycle_length


class WindowDoesNotFit(Exception):
    """The regimen's typical window does not occur inside this cycle length."""


def resolve_window(regimen: Regimen, override: tuple[int, int] | None, cycle_length: int) -> tuple[int, int]:
    """Care-team override wins. Otherwise clamp the regimen window to days 1..cycle_length-1
    (day cycle_length is the next infusion day); raise if no day of it fits."""
    if override:
        return override
    start, end = max(1, regimen.nadir_start_day), min(regimen.nadir_end_day, cycle_length - 1)
    if start > end:
        raise WindowDoesNotFit
    return start, end


def phase_for_day(cd: int, window: tuple[int, int], cycle_length: int, shoulder: int) -> Phase:
    start, end = window
    if cd == 0:
        return "infusion"
    if start <= cd <= end:
        return "nadir"
    if start - shoulder <= cd < start or end < cd <= end + shoulder:
        return "lower"  # cd is always within 1..cycle_length-1, so shoulders never wrap
    return "baseline"


def nadir_window_dates(
    last_infusion: date, start_date: date, window: tuple[int, int], cycle_length: int
) -> tuple[date, date] | None:
    """First nadir window overlapping the 14 days from start_date, or None."""
    last_day = start_date + timedelta(days=LOOKAHEAD_DAYS - 1)
    first_cycle = (start_date - last_infusion).days // cycle_length
    for k in range(max(first_cycle - 1, 0), first_cycle + 3):
        base = last_infusion + timedelta(days=k * cycle_length)
        ws, we = base + timedelta(days=window[0]), base + timedelta(days=window[1])
        if we >= start_date and ws <= last_day:
            return ws, we
    return None
