from datetime import date, timedelta

import pytest

from nadir_planner.config.settings import load_config
from nadir_planner.data_sources.cdc_wastewater import SiteReading
from nadir_planner.data_sources.who_flunet import FluWeek
from nadir_planner.engine.community import apply_manual, us_levels, who_level

CFG = load_config()
CUT = CFG["cdc_cutoffs"]
START = date(2026, 12, 26)
WE = date(2026, 12, 12)


def rd(pathogen, wval, week_end=WE):
    return SiteReading(state="Pennsylvania", pathogen=pathogen, site_wval=wval, week_end=week_end)


def by_virus(levels):
    return {c.virus: c for c in levels}


def test_cutoffs_match_cdc_table():
    assert CUT["flu_a"] == [2.4, 5.5, 10.2, 15.6]
    assert CUT["covid"] == [2.6, 4.9, 7.9, 11.6]
    assert CUT["rsv"] == [1.7, 3.4, 5.4, 8.1]


def test_state_median_maps_to_cutoff():
    rows = [rd("flu_a", v) for v in (9.0, 12.0, 20.0)]  # median 12.0 -> High (>10.2, <=15.6)
    c = by_virus(us_levels(rows, "Pennsylvania", START, CUT, 21))["flu_a"]
    assert c.level == 3 and c.site_count == 3 and c.week_end == WE and not c.stale


@pytest.mark.parametrize("val,level", [(2.4, 0), (2.5, 1), (5.5, 1), (10.2, 2), (15.6, 3), (15.7, 4)])
def test_boundaries_are_inclusive_upper_bounds(val, level):
    c = by_virus(us_levels([rd("flu_a", val)], "Pennsylvania", START, CUT, 21))["flu_a"]
    assert c.level == level


def test_latest_week_only():
    rows = [rd("covid", 20.0, WE - timedelta(days=7)), rd("covid", 1.0, WE)]
    assert by_virus(us_levels(rows, "Pennsylvania", START, CUT, 21))["covid"].level == 0


def test_state_with_no_sites_is_missing_not_zero():
    levels = by_virus(us_levels([], "Nowhere", START, CUT, 21))
    assert set(levels) == {"covid", "flu_a", "rsv"}
    assert all(c.level is None and c.stale for c in levels.values())


def test_data_older_than_21_days_is_missing():
    old = START - timedelta(days=22)
    assert by_virus(us_levels([rd("rsv", 9.0, old)], "Pennsylvania", START, CUT, 21))["rsv"].level is None
    ok = START - timedelta(days=21)
    assert by_virus(us_levels([rd("rsv", 9.0, ok)], "Pennsylvania", START, CUT, 21))["rsv"].level == 4


def weeks(pcts, last=WE):
    out = []
    n = len(pcts)
    for i, p in enumerate(pcts):
        out.append(FluWeek(country_code="IN", week_end=last - timedelta(weeks=n - 1 - i),
                           inf_all=int(p), spec_processed=100))
    return out


def test_who_ratio_uses_sum_inf_over_sum_specimens():
    w = weeks([5] * 52 + [5])
    w[-1] = FluWeek(country_code="IN", week_end=WE, inf_all=10, spec_processed=200)  # 5% = equals history
    assert who_level(w, "India", START, 21).level == 1


def test_who_level_vs_own_52_week_history():
    hist = list(range(1, 53))  # 1..52 %
    low = who_level(weeks(hist + [20]), "India", START, 21)   # <= median(26.5)
    mod = who_level(weeks(hist + [40]), "India", START, 21)   # <= p80 (~42)
    high = who_level(weeks(hist + [60]), "India", START, 21)
    assert (low.level, mod.level, high.level) == (1, 2, 3)
    assert low.virus == "flu" and low.region == "India" and low.source_id == "who_flunet"


def test_who_no_recent_weeks_missing():
    old = weeks([5] * 20, last=START - timedelta(days=40))
    c = who_level(old, "India", START, 21)
    assert c.level is None and c.stale


def test_who_too_little_history_is_missing():
    assert who_level(weeks([5, 6, 7]), "India", START, 21).level is None


def test_who_zero_specimens_week_ignored():
    w = weeks([5] * 20) + [FluWeek(country_code="IN", week_end=WE + timedelta(days=7), inf_all=0, spec_processed=0)]
    assert who_level(w, "India", START + timedelta(days=7), 21).week_end == WE


def test_manual_level_used_only_when_missing():
    missing = us_levels([], "Nowhere", START, CUT, 21)
    out = by_virus(apply_manual(missing, "a_lot"))
    assert out["flu_a"].level == 3 and out["flu_a"].set_by_user and out["flu_a"].source_id == "user_setting"
    assert out["covid"].level is None  # manual is flu only
    present = us_levels([rd("flu_a", 1.0)], "Pennsylvania", START, CUT, 21)
    assert by_virus(apply_manual(present, "a_lot"))["flu_a"].level == 0


def test_missing_without_manual_adds_no_level():
    missing = us_levels([], "Nowhere", START, CUT, 21)
    assert apply_manual(missing, None) == missing


@pytest.mark.parametrize("m,lvl", [("low", 1), ("some", 2), ("a_lot", 3)])
def test_manual_mapping_on_who_chip(m, lvl):
    c = who_level([], "India", START, 21)
    assert apply_manual([c], m)[0].level == lvl
