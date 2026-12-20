import json
from datetime import date
from pathlib import Path

import pytest

from nadir_planner.config.settings import load_config, load_regimens
from nadir_planner.data_sources.open_meteo import WeatherDay
from nadir_planner.engine.calendar import build_days
from nadir_planner.engine.nadir import resolve_window
from nadir_planner.schemas.plan import CommunityLevel

CASES = json.loads((Path(__file__).parent.parent / "scenarios" / "calendar_cases.json").read_text())["cases"]
CFG = load_config()
REG = load_regimens()


def run(case):
    reg = REG[case["regimen_id"]]
    ov = tuple(case["override"]) if case["override"] else None
    return build_days(
        date.fromisoformat(case["start_date"]), date.fromisoformat(case["last_infusion"]),
        case["cycle_length"], resolve_window(reg, ov, case["cycle_length"]),
        [CommunityLevel(**c) for c in case["community"]],
        {date.fromisoformat(w["date"]): WeatherDay(**w) for w in case["weather"]},
        CFG, reg.source_id,
    )


def test_at_least_six_cases_including_maria_and_delhi():
    ids = {c["id"] for c in CASES}
    assert len(CASES) >= 6 and any("maria" in i for i in ids) and any("delhi" in i for i in ids)


@pytest.mark.parametrize("case", CASES, ids=lambda c: c["id"])
def test_expected_ratings(case):
    days = {d.date.isoformat(): d for d in run(case)}
    assert len(days) == 14
    for day, expected in case["expected"].items():
        assert days[day].ratings == expected, day


@pytest.mark.parametrize("case", CASES, ids=lambda c: c["id"])
def test_reasons_have_sources_and_non_baseline_days_have_two(case):
    for d in run(case):
        assert d.reasons and all(r.source_id in CFG["sources"] for r in d.reasons)
        if d.phase in ("nadir", "lower") and any(c["level"] is not None for c in case["community"]):
            assert len(d.reasons) >= 2, d.date


def test_maria_better_days():
    case = next(c for c in CASES if c["id"].startswith("maria"))
    days = {d.date.isoformat(): d for d in run(case)}
    for day, better in case["expected_better"].items():
        for act, want in better.items():
            assert days[day].better_day[act].isoformat() == want


def test_maria_exposure_on_the_first_nadir_day():
    case = next(c for c in CASES if c["id"].startswith("maria"))
    days = {d.date.isoformat(): d for d in run(case)}
    assert days["2026-12-30"].exposure.model_dump() == {"phase": 2, "community": 2, "icy": 0, "total": 4, "max": 5}
    assert days["2026-12-26"].exposure.total == 2  # baseline day, community High
