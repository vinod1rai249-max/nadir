import json
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest

from nadir_planner.data_sources.cache import FeedCache

T0 = datetime(2026, 12, 26, 12, 0, tzinfo=UTC)


class Clock:
    def __init__(self):
        self.now = T0

    def __call__(self):
        return self.now


def make_cache(tmp_path: Path, clock=None, snapshots: dict | None = None):
    snap = tmp_path / "snap"
    snap.mkdir()
    for k, v in (snapshots or {}).items():
        (snap / f"{k}.json").write_text(
            json.dumps({"fetched_at": "2026-12-01T00:00:00+00:00", "value": v}), encoding="utf-8"
        )
    return FeedCache(tmp_path / "data", snap, clock or Clock())


def counting(value):
    calls = []

    def fetch():
        calls.append(1)
        return value

    return fetch, calls


def failing():
    raise RuntimeError("feed down")


# ---- cache ----
def test_fresh_cache_skips_fetch(tmp_path):
    c = make_cache(tmp_path)
    fetch, calls = counting({"a": 1})
    c.get_or_fetch("cdc", "PA", 3600, fetch)
    r = c.get_or_fetch("cdc", "PA", 3600, fetch)
    assert len(calls) == 1
    assert r.value == {"a": 1} and r.from_cache and not r.stale


def test_expired_cache_refetches(tmp_path):
    clock = Clock()
    c = make_cache(tmp_path, clock)
    fetch, calls = counting([1])
    c.get_or_fetch("cdc", "PA", 3600, fetch)
    clock.now += timedelta(seconds=3601)
    r = c.get_or_fetch("cdc", "PA", 3600, fetch)
    assert len(calls) == 2 and not r.from_cache and r.fetched_at == clock.now


def test_fetch_failure_returns_stale_cache_marked_stale(tmp_path):
    clock = Clock()
    c = make_cache(tmp_path, clock)
    c.get_or_fetch("cdc", "PA", 3600, lambda: [1])
    clock.now += timedelta(hours=5)
    r = c.get_or_fetch("cdc", "PA", 3600, failing)
    assert r.value == [1] and r.stale and r.from_cache and not r.missing


def test_no_cache_falls_back_to_snapshot_marked_stale(tmp_path):
    c = make_cache(tmp_path, snapshots={"cdc_pa": ["snap"]})
    r = c.get_or_fetch("cdc", "PA", 3600, failing, snapshot_key="cdc_pa")
    assert r.value == ["snap"] and r.stale and r.from_cache


def test_nothing_available_returns_missing_not_raise(tmp_path):
    c = make_cache(tmp_path)
    r = c.get_or_fetch("cdc", "PA", 3600, failing)
    assert r.missing and r.value is None and r.stale


def test_cache_key_is_filesystem_safe(tmp_path):
    c = make_cache(tmp_path)
    for key in ["दिल्ली", r"a b/c\d:e?*", "x" * 500]:
        r = c.get_or_fetch("geo", key, 3600, lambda: {"ok": True})
        assert r.value == {"ok": True}
        assert c.get_or_fetch("geo", key, 3600, failing).from_cache


def test_corrupt_cache_file_is_ignored(tmp_path):
    c = make_cache(tmp_path)
    c.get_or_fetch("cdc", "PA", 3600, lambda: [1])
    for f in (tmp_path / "data").rglob("*.json"):
        f.write_text("{not json", encoding="utf-8")
    r = c.get_or_fetch("cdc", "PA", 3600, lambda: [2])
    assert r.value == [2]


@pytest.mark.parametrize("ttl", [0])
def test_zero_ttl_always_fetches(tmp_path, ttl):
    c = make_cache(tmp_path)
    fetch, calls = counting(1)
    c.get_or_fetch("f", "k", ttl, fetch)
    c.get_or_fetch("f", "k", ttl, fetch)
    assert len(calls) == 2


# ---- open-meteo ----
import httpx

from nadir_planner.data_sources.open_meteo import Location, OpenMeteoClient

FIX = Path(__file__).parent / "fixtures"


def fx(name: str) -> str:
    return (FIX / name).read_text(encoding="utf-8")


def meteo(tmp_path, seen=None):
    def handler(req: httpx.Request) -> httpx.Response:
        if seen is not None:
            seen.append(req)
        if "geocoding" in req.url.host:
            q = req.url.params["name"]
            name = {"19104": "geocode_19104", "Delhi": "geocode_delhi"}.get(q, "geocode_empty")
            return httpx.Response(200, text=fx(f"{name}.json"))
        lat = float(req.url.params["latitude"])
        return httpx.Response(200, text=fx("forecast_philadelphia.json" if lat > 35 else "forecast_delhi.json"))

    http = httpx.Client(transport=httpx.MockTransport(handler))
    return OpenMeteoClient(http, make_cache(tmp_path))


def test_geocode_zip_19104_is_philadelphia_pa(tmp_path):
    loc = meteo(tmp_path).geocode("19104")
    assert (loc.name, loc.admin1, loc.country_code) == ("Philadelphia", "Pennsylvania", "US")
    assert loc.timezone == "America/New_York"


def test_geocode_delhi_country_in(tmp_path):
    loc = meteo(tmp_path).geocode("Delhi")
    assert loc.country_code == "IN" and loc.timezone == "Asia/Kolkata"


def test_geocode_empty_returns_none(tmp_path):
    assert meteo(tmp_path).geocode("zzzzqqxx") is None


def test_forecast_parses_16_days(tmp_path):
    loc = Location(name="Philadelphia", admin1="Pennsylvania", country_code="US",
                   lat=39.95, lon=-75.16, timezone="America/New_York")
    days = meteo(tmp_path).forecast(loc)
    assert len(days) == 16
    assert days[0].date.isoformat() == "2026-12-20"
    assert days[0].temp_min_c <= days[0].temp_max_c


def test_geocode_cached_30_days(tmp_path):
    seen: list = []
    c = meteo(tmp_path, seen)
    c.geocode("19104")
    c.geocode("19104")
    assert len(seen) == 1


def test_geocode_unicode_query(tmp_path):
    assert meteo(tmp_path).geocode("दिल्ली") is None
