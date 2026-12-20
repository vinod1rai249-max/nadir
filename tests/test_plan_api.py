import pytest
from fastapi.testclient import TestClient

from nadir_planner.api.main import create_app
from nadir_planner.config.settings import Settings
from nadir_planner.data_sources.cache import FeedCache
from tests.fixture_clients import PINNED_NOW, down_transport, make_clients

DISCLAIMER_START = "Nadir is a planning and education tool. It is not medical advice"
TODAY = PINNED_NOW.date()


def make_app(tmp_path, transport=None, snapshots=True, dist=False):
    if dist:
        (tmp_path / "dist" / "assets").mkdir(parents=True)
        (tmp_path / "dist" / "index.html").write_text("<html>app</html>")
        (tmp_path / "dist" / "assets" / "x.js").write_text("console.log(1)")
    s = Settings(data_dir=tmp_path / "data", frontend_dist=tmp_path / "dist")
    if not snapshots:
        s.snapshot_dir = tmp_path / "nosnap"
    clock = lambda: PINNED_NOW
    cache = FeedCache(s.data_dir, s.snapshot_dir, clock)
    return create_app(s, clock=clock, clients=make_clients(cache, transport))


def body(**over):
    b = {"regimen_id": "ac", "last_infusion": "2026-12-20", "cycle_length_days": 21, "location": "19104",
         "start_date": TODAY.isoformat(), "gcsf": False}
    b.update(over)
    return b


@pytest.fixture
def client(tmp_path):
    return TestClient(make_app(tmp_path))


def test_plan_returns_14_days_with_disclaimer_verbatim(client):
    r = client.post("/api/v1/plan", json=body())
    assert r.status_code == 200
    j = r.json()
    assert len(j["days"]) == 14 and j["days"][0]["date"] == "2026-12-26"
    assert j["disclaimer"].startswith(DISCLAIMER_START) and "100.4°F (38°C)" in j["disclaimer"]
    assert j["location"]["name"] == "Philadelphia" and j["location"]["admin1"] == "Pennsylvania"
    assert j["nadir_window"] == {"start_date": "2026-12-30", "end_date": "2027-01-03",
                                 "source_id": "davis_doxorubicin"}
    assert {c["virus"] for c in j["community"]} == {"covid", "flu_a", "rsv"}
    assert j["days"][4]["phase"] == "nadir" and j["days"][0]["weather"] is not None
    assert j["days"][12]["weather"] is None  # beyond forecast fixture range


def test_infusion_in_future_422(client):
    assert client.post("/api/v1/plan", json=body(last_infusion="2026-12-27")).status_code == 422


def test_infusion_on_start_date_is_day_zero(client):
    j = client.post("/api/v1/plan", json=body(last_infusion="2026-12-26")).json()
    assert j["days"][0]["phase"] == "infusion" and j["days"][0]["cycle_day"] == 0


def test_infusion_older_than_60_days_422_but_60_ok(client):
    assert client.post("/api/v1/plan", json=body(last_infusion="2026-10-26")).status_code == 422
    assert client.post("/api/v1/plan", json=body(last_infusion="2026-10-27")).status_code == 200


def test_short_cycle_with_old_infusion_wraps(client):
    r = client.post("/api/v1/plan", json=body(last_infusion="2026-10-27", cycle_length_days=7,
                                              nadir_override={"start_day": 2, "end_day": 4}))
    assert r.status_code == 200 and r.json()["days"][0]["cycle_day"] == 60 % 7


def test_start_date_outside_today_pm1_422(client):
    assert client.post("/api/v1/plan", json=body(start_date="2026-12-29")).status_code == 422
    assert client.post("/api/v1/plan", json=body(start_date="2026-12-24")).status_code == 422
    assert client.post("/api/v1/plan", json=body(start_date="2026-12-27")).status_code == 200
    assert client.post("/api/v1/plan", json=body(start_date="2026-12-25")).status_code == 200


@pytest.mark.parametrize("n", [6, 43])
def test_cycle_length_bounds_422(client, n):
    assert client.post("/api/v1/plan", json=body(cycle_length_days=n)).status_code == 422


@pytest.mark.parametrize("ov", [{"start_day": 5, "end_day": 30}, {"start_day": 9, "end_day": 5},
                                {"start_day": 0, "end_day": 5}])
def test_override_out_of_range_422(client, ov):
    assert client.post("/api/v1/plan", json=body(nadir_override=ov)).status_code == 422


def test_override_wins(client):
    j = client.post("/api/v1/plan", json=body(nadir_override={"start_day": 6, "end_day": 8})).json()
    assert [d["phase"] for d in j["days"][:3]] == ["nadir"] * 3
    assert j["nadir_window"]["source_id"] == "care_team"


def test_unknown_regimen_422(client):
    assert client.post("/api/v1/plan", json=body(regimen_id="nope")).status_code == 422


def test_unknown_location_returns_location_not_found(client):
    r = client.post("/api/v1/plan", json=body(location="zzzzqqxx"))
    assert r.status_code == 404 and r.json()["error"]["code"] == "location_not_found"


def test_unicode_overlong_and_blank_location(client):
    assert client.post("/api/v1/plan", json=body(location="दिल्ली")).status_code == 404
    assert client.post("/api/v1/plan", json=body(location="x" * 101)).status_code == 422
    assert client.post("/api/v1/plan", json=body(location="   ")).status_code == 422


def test_us_location_uses_cdc_non_us_uses_flunet(client):
    us = client.post("/api/v1/plan", json=body()).json()
    assert {c["source_id"] for c in us["community"]} == {"cdc_wastewater"}
    assert set(us["data_freshness"]) >= {"cdc_wastewater", "open_meteo"}
    india = client.post("/api/v1/plan", json=body(location="Delhi", regimen_id="docetaxel",
                                                  last_infusion="2026-12-22")).json()
    assert [c["virus"] for c in india["community"]] == ["flu"]
    assert india["community"][0]["source_id"] == "who_flunet" and india["community"][0]["level"] in (1, 2, 3)
    assert "who_flunet" in india["data_freshness"]


def test_all_feeds_down_uses_snapshots_and_marks_stale(tmp_path):
    c = TestClient(make_app(tmp_path, transport=down_transport()))
    r = c.post("/api/v1/plan", json=body())
    assert r.status_code == 200
    j = r.json()
    assert "stale_data" in j["notes"] and j["data_freshness"]["cdc_wastewater"]["stale"] is True
    assert any(c["level"] is not None and c["stale"] for c in j["community"])


def test_all_feeds_down_and_no_snapshot_for_location_is_503_not_404(tmp_path):
    c = TestClient(make_app(tmp_path, transport=down_transport(), snapshots=False))
    r = c.post("/api/v1/plan", json=body())
    assert r.status_code == 503 and r.json()["error"]["code"] == "location_service_unavailable"


def test_snapshot_data_beats_manual_level_when_feeds_down(tmp_path):
    c = TestClient(make_app(tmp_path, transport=down_transport()))
    j = c.post("/api/v1/plan", json=body(location="Delhi", regimen_id="docetaxel", last_infusion="2026-12-22",
                                         manual_flu_level="a_lot")).json()
    flu = j["community"][0]
    assert flu["level"] in (1, 2, 3) and not flu["set_by_user"] and flu["stale"]
    assert "manual_level_used" not in j["notes"]


def test_manual_level_used_when_feed_has_no_recent_data(tmp_path):
    import httpx

    from tests.fixture_clients import fx, handler

    def empty_flunet(req):
        if "who.int" in req.url.host:
            return httpx.Response(200, text=fx("flunet_empty.csv"))
        return handler(req)

    c = TestClient(make_app(tmp_path, transport=httpx.MockTransport(empty_flunet), snapshots=False))
    base = body(location="Delhi", regimen_id="docetaxel", last_infusion="2026-12-22")
    none = c.post("/api/v1/plan", json=base).json()
    assert none["community"][0]["level"] is None
    assert any(r["key"] == "reason.community_unavailable" for r in none["days"][0]["reasons"])
    j = c.post("/api/v1/plan", json={**base, "manual_flu_level": "a_lot"}).json()
    assert j["community"][0]["level"] == 3 and j["community"][0]["set_by_user"]
    assert "manual_level_used" in j["notes"]


def test_gcsf_adds_note_not_rating_change(client):
    a = client.post("/api/v1/plan", json=body(gcsf=False)).json()
    b = client.post("/api/v1/plan", json=body(gcsf=True)).json()
    assert [d["ratings"] for d in a["days"]] == [d["ratings"] for d in b["days"]]
    assert "gcsf_note" in b["notes"] and "gcsf_note" not in a["notes"]


def test_request_body_not_logged(tmp_path, caplog):
    import logging

    caplog.set_level(logging.INFO)
    c = TestClient(make_app(tmp_path))
    c.post("/api/v1/plan", json=body(location="SECRETCITY123", last_infusion="2026-12-18"))
    out = caplog.text
    assert '"/api/v1/plan"' in out and "SECRETCITY123" not in out and "2026-12-18" not in out


def test_regimens_sources_health_endpoints(client):
    reg = client.get("/api/v1/regimens").json()
    assert {r["id"] for r in reg} == {"ac", "docetaxel", "paclitaxel", "other"}
    assert all(r["source_id"] and r["default_cycle_length_days"] == 21 for r in reg)
    src = client.get("/api/v1/sources").json()
    assert any(s["id"] == "cdc_wastewater" and s["url"].startswith("https://") for s in src)
    client.post("/api/v1/plan", json=body())
    h = client.get("/api/v1/health").json()
    assert h["status"] == "ok" and "cdc_wastewater" in h["feeds"]


def test_root_redirects_and_spa_fallback(tmp_path):
    c = TestClient(make_app(tmp_path, dist=True))
    r = c.get("/", follow_redirects=False)
    assert r.status_code in (302, 307) and r.headers["location"].endswith("/app/")
    assert "app" in c.get("/app/").text
    assert "app" in c.get("/app/day/2026-12-30").text
    assert c.get("/app/assets/x.js").text == "console.log(1)"
    assert "[project]" not in c.get("/app/%2e%2e/%2e%2e/pyproject.toml").text  # traversal never leaks a file


def test_openapi_documents_disclaimer(client):
    assert "disclaimer" in str(client.get("/openapi.json").json()["components"]["schemas"]["PlanResponse"])


def test_days_include_precautions_per_activity(client):
    j = client.post("/api/v1/plan", json=body()).json()
    for day in j["days"]:
        assert set(day["precautions"]) == {"errands", "visits", "travel"}
        assert all(2 <= len(v) <= 4 for v in day["precautions"].values())
    nadir = j["days"][4]
    assert nadir["ratings"]["visits"] == "avoid"
    assert any(p["key"] == "precaution.postpone_or_delegate" for p in nadir["precautions"]["visits"])


def test_regimen_window_that_does_not_fit_cycle_is_422_with_code(client):
    r = client.post("/api/v1/plan", json=body(regimen_id="paclitaxel", cycle_length_days=7))
    assert r.status_code == 422 and r.json()["error"]["code"] == "regimen_window_exceeds_cycle"
    # but the care team's own days always work
    ok = client.post("/api/v1/plan", json=body(regimen_id="paclitaxel", cycle_length_days=7,
                                               nadir_override={"start_day": 3, "end_day": 5}))
    assert ok.status_code == 200


@pytest.mark.parametrize("regimen", ["ac", "docetaxel", "paclitaxel", "other"])
@pytest.mark.parametrize("cycle", [7, 14, 21])
def test_window_strip_matches_nadir_days_in_grid(client, regimen, cycle):
    r = client.post("/api/v1/plan", json=body(regimen_id=regimen, cycle_length_days=cycle,
                                              last_infusion="2026-12-22"))
    if r.status_code == 422:
        assert r.json()["error"]["code"] == "regimen_window_exceeds_cycle"
        return
    j = r.json()
    nadir_dates = [d["date"] for d in j["days"] if d["phase"] == "nadir"]
    w = j["nadir_window"]
    if w is None:
        assert nadir_dates == []
        return
    in_strip = [d["date"] for d in j["days"] if w["start_date"] <= d["date"] <= w["end_date"]]
    assert in_strip and nadir_dates[: len(in_strip)] == in_strip  # strip names the first window; short cycles repeat it


AMBIGUOUS_ZIP = {"results": [
    {"id": 1, "name": "Paris", "latitude": 48.85, "longitude": 2.35, "country_code": "FR", "country": "France",
     "admin1": "Île-de-France", "timezone": "Europe/Paris"},
    {"id": 2, "name": "Addison", "latitude": 32.96, "longitude": -96.83, "country_code": "US",
     "country": "United States", "admin1": "Texas", "timezone": "America/Chicago"}]}


def test_ambiguous_zip_prefers_us_match(tmp_path):
    import httpx

    from tests.fixture_clients import handler

    def h(req):
        if "geocoding" in req.url.host and req.url.params["name"] == "75001":
            return httpx.Response(200, json=AMBIGUOUS_ZIP)
        return handler(req)

    c = TestClient(make_app(tmp_path, transport=httpx.MockTransport(h)))
    j = c.post("/api/v1/plan", json=body(location="75001")).json()
    assert (j["location"]["name"], j["location"]["country_code"]) == ("Addison", "US")


def test_geocoder_outage_is_503_not_location_not_found(tmp_path):
    c = TestClient(make_app(tmp_path, transport=down_transport(), snapshots=False))
    r = c.post("/api/v1/plan", json=body(location="Somewhere New"))
    assert r.status_code == 503 and r.json()["error"]["code"] == "location_service_unavailable"


def test_days_include_an_exposure_breakdown(client):
    j = client.post("/api/v1/plan", json=body()).json()
    for d in j["days"]:
        e = d["exposure"]
        assert e["total"] == e["phase"] + e["community"] + e["icy"] and 0 <= e["total"] <= e["max"] == 5
    assert j["days"][4]["exposure"]["phase"] == 2  # Dec 30 is a nadir day for Maria


def test_response_includes_the_whole_cycle_phase_strip(client):
    j = client.post("/api/v1/plan", json=body()).json()
    cyc = j["cycle"]
    assert cyc["length"] == 21 and len(cyc["phases"]) == 21
    assert cyc["day"] == 6  # Dec 26 is day 6 of a cycle that began Dec 20
    assert cyc["phases"][0] == "infusion" and cyc["phases"][10] == "nadir" and cyc["phases"][20] == "baseline"
    assert cyc["phases"][7] == "lower"


def test_cycle_strip_follows_a_care_team_override(client):
    j = client.post("/api/v1/plan", json=body(nadir_override={"start_day": 6, "end_day": 8})).json()
    assert [i for i, p in enumerate(j["cycle"]["phases"]) if p == "nadir"] == [6, 7, 8]


def test_health_reports_feed_outcome_counters(client):
    assert client.get("/api/v1/health").json()["feed_stats"] == {}
    client.post("/api/v1/plan", json=body())
    client.post("/api/v1/plan", json=body())  # second call is served from the cache
    stats = client.get("/api/v1/health").json()["feed_stats"]
    assert stats["geocode"]["live"] == 1 and stats["geocode"]["cache_hit"] >= 1
    assert stats["cdc"]["live"] == 1 and stats["forecast"]["live"] == 1


def test_health_counts_snapshot_fallbacks_when_feeds_are_down(tmp_path):
    c = TestClient(make_app(tmp_path, transport=down_transport()))
    c.post("/api/v1/plan", json=body())
    stats = c.get("/api/v1/health").json()["feed_stats"]
    assert stats["cdc"]["snapshot"] == 1 and "live" not in stats["cdc"]
    assert "19104" not in str(stats)
