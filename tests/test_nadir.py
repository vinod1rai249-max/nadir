from datetime import date, timedelta

import pytest

from nadir_planner.config.settings import load_regimens
from nadir_planner.engine.nadir import (
    cycle_day,
    nadir_window_dates,
    phase_for_day,
    resolve_window,
)

R = load_regimens()
LAST = date(2026, 12, 20)


def test_cycle_day_zero_on_infusion():
    assert cycle_day(LAST, LAST, 21) == 0


def test_cycle_wraps_after_cycle_length():
    assert cycle_day(LAST, date(2027, 1, 10), 21) == 0
    assert cycle_day(LAST, date(2027, 1, 12), 21) == 2


def test_cycle_across_year_boundary():
    assert cycle_day(LAST, date(2027, 1, 3), 21) == 14


def test_wrap_math_infusion_60_days_back_short_cycle():
    assert cycle_day(date(2026, 12, 26) - timedelta(days=60), date(2026, 12, 26), 7) == 4


def test_ac_window_days_10_to_14_nadir():
    w = resolve_window(R["ac"], None, 21)
    assert w == (10, 14)
    assert [phase_for_day(d, w, 21, 3) for d in (10, 12, 14)] == ["nadir"] * 3


def test_shoulders_are_lower_three_days_each_side():
    w = (10, 14)
    assert [phase_for_day(d, w, 21, 3) for d in (7, 8, 9, 15, 16, 17)] == ["lower"] * 6
    assert phase_for_day(6, w, 21, 3) == "baseline"
    assert phase_for_day(18, w, 21, 3) == "baseline"


def test_shoulders_clamped_to_cycle():
    # window starts at day 2: shoulder would reach day -1/0; day 0 stays infusion, day 1 lower
    assert phase_for_day(0, (2, 4), 21, 3) == "infusion"
    assert phase_for_day(1, (2, 4), 21, 3) == "lower"
    # window near cycle end: shoulder never wraps into day 0 of the next cycle
    assert phase_for_day(20, (18, 20), 21, 3) == "nadir"
    assert [phase_for_day(d, (17, 19), 21, 3) for d in (20,)] == ["lower"]


def test_override_beats_regimen():
    assert resolve_window(R["ac"], (6, 8), 21) == (6, 8)


def test_day_zero_is_infusion_phase():
    assert phase_for_day(0, (10, 14), 21, 3) == "infusion"


def test_maria_dec_30_is_nadir_day_10():
    d = date(2026, 12, 30)
    cd = cycle_day(LAST, d, 21)
    assert cd == 10 and phase_for_day(cd, (10, 14), 21, 3) == "nadir"


def test_unknown_regimen_uses_cdc_default():
    assert resolve_window(R["other"], None, 21) == (7, 12)


def test_nadir_window_dates_for_maria():
    assert nadir_window_dates(LAST, date(2026, 12, 26), (10, 14), 21) == (date(2026, 12, 30), date(2027, 1, 3))


def test_nadir_window_dates_none_when_out_of_range():
    assert nadir_window_dates(LAST, date(2026, 12, 20), (18, 19), 28) is None


def test_nadir_window_dates_next_cycle_when_current_passed():
    # day 17 of cycle: this cycle's window has ended; next window starts Jan 10 + 10 = Jan 20 (out of 14d) -> None
    assert nadir_window_dates(LAST, date(2027, 1, 6), (10, 14), 21) is None
    assert nadir_window_dates(LAST, date(2027, 1, 12), (10, 14), 21) == (date(2027, 1, 20), date(2027, 1, 24))


@pytest.mark.parametrize("cd", range(21))
def test_every_cycle_day_has_a_phase(cd):
    assert phase_for_day(cd, (10, 14), 21, 3) in {"infusion", "baseline", "lower", "nadir"}


def test_window_clamped_to_cycle_and_never_includes_next_infusion_day():
    from nadir_planner.engine.nadir import WindowDoesNotFit

    assert resolve_window(R["ac"], None, 21) == (10, 14)
    assert resolve_window(R["ac"], None, 14) == (10, 13)  # day 14 is the next infusion day
    assert resolve_window(R["ac"], (6, 8), 14) == (6, 8)
    with pytest.raises(WindowDoesNotFit):
        resolve_window(R["paclitaxel"], None, 7)  # days 9-13 never occur in a 7-day cycle
    with pytest.raises(WindowDoesNotFit):
        resolve_window(R["ac"], None, 7)
