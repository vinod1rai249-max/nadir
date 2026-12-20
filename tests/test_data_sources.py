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


# ---- cdc wastewater ----
from nadir_planner.data_sources.cdc_wastewater import CdcWastewaterClient


def cdc(tmp_path, seen=None, fail=False):
    def handler(req: httpx.Request) -> httpx.Response:
        if seen is not None:
            seen.append(req)
        if fail:
            raise httpx.ConnectError("down")
        where = req.url.params.get("$where", "")
        return httpx.Response(200, text=fx("cdc_empty.json" if "Nowhere" in where else "cdc_pa.json"))

    cache = make_cache(tmp_path)
    return CdcWastewaterClient(httpx.Client(transport=httpx.MockTransport(handler)), cache), cache


def test_cdc_parses_three_pathogens(tmp_path):
    rows, _ = cdc(tmp_path)[0].state_readings("Pennsylvania")
    assert {r.pathogen for r in rows} == {"covid", "flu_a", "rsv"}
    assert max(r.week_end for r in rows).isoformat() == "2026-12-12"
    assert all(r.state == "Pennsylvania" and r.site_wval >= 0 for r in rows)


def test_cdc_drops_rows_without_wval(tmp_path):
    rows = CdcWastewaterClient.parse(
        [{"state_territory": "X", "site_wval": "", "week_end": "2026-12-12", "pathogen_target": "RSV"},
         {"state_territory": "X", "week_end": "2026-12-12", "pathogen_target": "RSV"},
         {"state_territory": "X", "site_wval": "1.5", "week_end": "2026-12-12", "pathogen_target": "RSV"},
         {"state_territory": "X", "site_wval": "2", "week_end": "2026-12-12", "pathogen_target": "Other"}]
    )
    assert len(rows) == 1 and rows[0].site_wval == 1.5


def test_cdc_empty_state_returns_empty_list(tmp_path):
    rows, res = cdc(tmp_path)[0].state_readings("Nowhere")
    assert rows == [] and not res.missing


def test_cdc_query_uses_state_filter(tmp_path):
    seen: list = []
    cdc(tmp_path, seen)[0].state_readings("Pennsylvania")
    where = seen[0].url.params["$where"]
    assert "state_territory='Pennsylvania'" in where and "week_end >" in where


def test_cdc_state_name_with_quote_is_escaped(tmp_path):
    seen: list = []
    cdc(tmp_path, seen)[0].state_readings("O'Neill")
    assert "O''Neill" in seen[0].url.params["$where"]


def test_cdc_fallback_to_snapshot_marks_stale(tmp_path):
    http = httpx.Client(transport=httpx.MockTransport(lambda r: (_ for _ in ()).throw(httpx.ConnectError("x"))))
    cache = make_cache(tmp_path, snapshots={"cdc_pennsylvania": json.loads(fx("cdc_pa.json"))})
    rows, res = CdcWastewaterClient(http, cache).state_readings("Pennsylvania")
    assert rows and res.stale


# ---- who flunet ----
from nadir_planner.data_sources.who_flunet import WhoFluNetClient


def flunet(tmp_path, body=None, fail=False):
    def handler(req: httpx.Request) -> httpx.Response:
        if fail:
            raise httpx.ConnectError("down")
        iso = "ZZ" if "'ZZ'" in req.url.params.get("$filter", "") else "IN"
        return httpx.Response(200, text=body if body is not None else fx(f"flunet_{'empty' if iso == 'ZZ' else 'in'}.csv"))

    return WhoFluNetClient(httpx.Client(transport=httpx.MockTransport(handler)), make_cache(tmp_path))


def test_flunet_sums_sentinel_and_nonsentinel_per_week(tmp_path):
    weeks, _ = flunet(tmp_path).country_weeks("IN")
    last = [w for w in weeks if w.week_end.isoformat() == "2026-12-13"]
    assert len(last) == 1
    rows = [r for r in __import__("csv").DictReader(fx("flunet_in.csv").splitlines())
            if r["ISO_WEEKSTARTDATE"] == "2026-12-07"]
    assert last[0].inf_all == sum(int(r["INF_ALL"] or 0) for r in rows)
    assert last[0].spec_processed == sum(int(r["SPEC_PROCESSED_NB"] or 0) for r in rows)
    assert weeks == sorted(weeks, key=lambda w: w.week_end)


def test_flunet_blank_counts_treated_as_zero():
    csv_text = "ISO2,ISO_WEEKSTARTDATE,ORIGIN_SOURCE,SPEC_PROCESSED_NB,INF_ALL\nIN,2026-12-07,SENTINEL,,\nIN,2026-12-07,NONSENTINEL,10,2\n"
    w = WhoFluNetClient.parse(csv_text)
    assert (w[0].inf_all, w[0].spec_processed) == (2, 10)


def test_flunet_unknown_country_empty(tmp_path):
    weeks, res = flunet(tmp_path).country_weeks("ZZ")
    assert weeks == [] and not res.missing


def test_flunet_snapshot_fallback(tmp_path):
    cache = make_cache(tmp_path, snapshots={"flunet_in": fx("flunet_in.csv")})
    http = httpx.Client(transport=httpx.MockTransport(lambda r: (_ for _ in ()).throw(httpx.ConnectError("x"))))
    weeks, res = WhoFluNetClient(http, cache).country_weeks("IN")
    assert weeks and res.stale


def test_flunet_garbage_csv_returns_empty():
    assert WhoFluNetClient.parse("<html>nope</html>") == []


# ---- feed counters (shown on /api/v1/health; counts only, never queries or values) ----
def test_cache_counts_each_outcome_by_feed(tmp_path):
    clock = Clock()
    c = make_cache(tmp_path, clock, snapshots={"cdc_pa": ["snap"]})
    c.get_or_fetch("cdc", "PA", 3600, lambda: [1])  # live
    c.get_or_fetch("cdc", "PA", 3600, failing)  # fresh cache hit (no fetch)
    clock.now += timedelta(hours=5)
    c.get_or_fetch("cdc", "PA", 3600, failing)  # stale cache fallback
    c.get_or_fetch("cdc", "TX", 3600, failing, snapshot_key="cdc_pa")  # snapshot fallback
    c.get_or_fetch("cdc", "OH", 3600, failing)  # nothing available
    assert c.stats["cdc"] == {"live": 1, "cache_hit": 1, "stale_cache": 1, "snapshot": 1, "missing": 1}


def test_cache_stats_start_empty_and_are_per_feed(tmp_path):
    c = make_cache(tmp_path)
    assert c.stats == {}
    c.get_or_fetch("forecast", "x", 3600, lambda: 1)
    assert set(c.stats) == {"forecast"}


def test_stats_never_contain_the_query(tmp_path):
    c = make_cache(tmp_path)
    c.get_or_fetch("geocode", "SECRETCITY", 3600, lambda: 1)
    assert "SECRETCITY" not in repr(c.stats)
