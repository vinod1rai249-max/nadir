from datetime import date

import pytest

from nadir_planner.config.settings import load_config, load_guidance
from nadir_planner.data_sources.open_meteo import WeatherDay
from nadir_planner.engine.guidance import precautions
from nadir_planner.engine.risk import better_days, rate_day
from nadir_planner.schemas.plan import CommunityLevel

CFG = load_config()
SOURCES = set(CFG["sources"])


def comm(level, virus="flu_a"):
    return CommunityLevel(virus=virus, level=level, label_key=f"level.{level}", region="Pennsylvania",
                          week_end=date(2026, 12, 12), source_id="cdc_wastewater")


def wx(tmin=5.0, precip=0.0):
    return WeatherDay(date=date(2026, 12, 30), temp_min_c=tmin, temp_max_c=tmin + 5, precip_mm=precip)


def rate(phase, level=None, weather=None):
    c = [comm(level)] if level is not None else []
    return rate_day(phase, 10, c, weather, CFG, "davis_doxorubicin")


# (phase, community level) -> points 0..5 (no ice)
@pytest.mark.parametrize(
    "phase,level,errands,visits,travel",
    [
        ("baseline", 0, "go", "go", "go"),            # 0
        ("lower", 0, "go", "go", "care"),             # 1
        ("lower", 2, "care", "care", "avoid"),        # 2
        ("nadir", 1, "care", "care", "avoid"),        # 2
        ("nadir", 2, "care", "avoid", "avoid"),       # 3
        ("nadir", 4, "avoid", "avoid", "avoid"),      # 4
        ("infusion", 3, "care", "care", "avoid"),     # 2
    ],
)
def test_threshold_table(phase, level, errands, visits, travel):
    ratings, _ = rate(phase, level)
    assert (ratings["errands"], ratings["visits"], ratings["travel"]) == (errands, visits, travel)


def test_icy_adds_point_only_for_errands_and_travel():
    base, _ = rate("lower", 2)  # 2 points
    icy, reasons = rate("lower", 2, wx(-3, 2))  # 3 points errands/travel, 2 visits
    assert base["errands"] == "care" and icy["errands"] == "care"
    icy4, _ = rate("nadir", 2, wx(-3, 2))  # errands 5 -> avoid, visits 4 -> avoid
    assert icy4["errands"] == "avoid"
    nad, _ = rate("baseline", 3, wx(-3, 2))  # errands 2+1=3 care; visits 2 care; travel 3 avoid
    assert (nad["errands"], nad["visits"], nad["travel"]) == ("care", "care", "avoid")
    assert any(r.key == "reason.icy" for r in reasons)


def test_freezing_without_precip_is_not_icy():
    _, reasons = rate("baseline", 0, wx(-5, 0.0))
    assert all(r.key != "reason.icy" for r in reasons)


def test_every_point_has_a_reason():
    _, reasons = rate("nadir", 4, wx(-3, 2))
    keys = [r.key for r in reasons]
    assert "reason.nadir" in keys and "reason.community" in keys and "reason.icy" in keys
    assert all(r.source_id in SOURCES for r in reasons)


def test_zero_point_day_has_baseline_reason():
    _, reasons = rate("baseline", 0)
    assert any(r.key == "reason.baseline" for r in reasons)


def test_infusion_day_informational_reason_only():
    ratings, reasons = rate("infusion", 0)
    assert ratings == {"errands": "go", "visits": "go", "travel": "go"}
    assert any(r.key == "reason.infusion" for r in reasons)


def test_missing_data_reason_when_community_unavailable():
    c = [CommunityLevel(virus="flu_a", level=None, label_key="level.none", region="Pennsylvania",
                        source_id="cdc_wastewater", stale=True)]
    ratings, reasons = rate_day("nadir", 10, c, None, CFG, "davis_doxorubicin")
    assert any(r.key == "reason.community_unavailable" for r in reasons)
    assert ratings["errands"] == "care"  # nadir alone = 2 points


def test_highest_level_virus_drives_points():
    c = [comm(1, "covid"), comm(3, "flu_a"), comm(0, "rsv")]
    ratings, reasons = rate_day("baseline", 3, c, None, CFG, "cdc_preventing")
    assert ratings["visits"] == "care" and ratings["travel"] == "avoid"
    assert [r.params["virus"] for r in reasons if r.key == "reason.community"] == ["flu_a"]


# ---- better day ----
def test_better_day_nearest_strictly_better_ties_earlier():
    day = lambda r: {"errands": r, "visits": r, "travel": r}
    days = [day("go"), day("care"), day("avoid"), day("avoid"), day("avoid"), day("care"), day("go")]
    # from index 3: nearest strictly-better 'care' at 1 and 5 (distance 2 each) -> earlier wins
    assert better_days(days, 3, 5)["visits"] == 1
    assert better_days(days, 0, 5)["visits"] is None  # already best


def test_better_day_none_when_no_improvement():
    day = {"errands": "avoid", "visits": "avoid", "travel": "avoid"}
    assert better_days([day] * 14, 5, 5) == {"errands": None, "visits": None, "travel": None}


def test_better_day_respects_radius():
    day = lambda r: {"errands": r, "visits": r, "travel": r}
    days = [day("go")] + [day("avoid")] * 8
    assert better_days(days, 7, 5)["errands"] is None
    assert better_days(days, 5, 5)["errands"] == 0


# ---- guidance ----
@pytest.mark.parametrize("activity", ["errands", "visits", "travel"])
@pytest.mark.parametrize("rating", ["go", "care", "avoid"])
def test_every_guidance_rating_has_2_to_4_sourced_precautions(activity, rating):
    items = precautions(activity, rating, load_guidance())
    assert 2 <= len(items) <= 4
    assert all(i.key.startswith("precaution.") and i.source_id in SOURCES for i in items)


# ---- exposure breakdown (drives the chart and the "why" shares; never changes ratings) ----
from nadir_planner.engine.risk import exposure_points


def test_exposure_breakdown_matches_the_rating_points():
    e = exposure_points("nadir", [comm(3)], wx(-3, 2), CFG)
    assert e == {"phase": 2, "community": 2, "icy": 1, "total": 5, "max": 5}
    e = exposure_points("lower", [comm(2)], None, CFG)
    assert e == {"phase": 1, "community": 1, "icy": 0, "total": 2, "max": 5}
    assert exposure_points("infusion", [], None, CFG)["total"] == 0
    assert exposure_points("baseline", [comm(None)], wx(5, 0), CFG)["total"] == 0


@pytest.mark.parametrize("phase", ["baseline", "infusion", "lower", "nadir"])
@pytest.mark.parametrize("level", [None, 0, 2, 4])
def test_exposure_never_disagrees_with_ratings(phase, level):
    c = [comm(level)] if level is not None else []
    ratings, _ = rate_day(phase, 10, c, wx(-3, 2), CFG, "davis_doxorubicin")
    e = exposure_points(phase, c, wx(-3, 2), CFG)
    th = CFG["engine"]["thresholds"]["errands"]
    expected = "avoid" if e["total"] >= th["avoid"] else "care" if e["total"] >= th["care"] else "go"
    assert ratings["errands"] == expected  # errands use phase + community + icy, same as the total
