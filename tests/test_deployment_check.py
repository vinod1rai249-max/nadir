import json

from scripts.check_deployment import check


def fake(responses):
    def fetch(url, data=None):
        for suffix, (status, body) in responses.items():
            if url.endswith(suffix):
                return status, body
        return 404, ""
    return fetch


PLAN = json.dumps({"days": [{}] * 14, "notes": [], "community": [{"level": 2, "stale": False}],
                   "data_freshness": {"cdc_wastewater": {"stale": False}}, "disclaimer": "Nadir is a planning and education tool."})
HEALTH = json.dumps({"status": "ok", "feeds": {}, "feed_stats": {}})
GOOD = {"/api/v1/health": (200, HEALTH), "/app/": (200, "<title>Nadir</title>"), "/api/v1/plan": (200, PLAN)}


def test_all_good():
    r = check("https://x.example", fake(GOOD), today="2026-12-26")
    assert r.ok and not r.failures and r.warnings == []


def test_unreachable_health_fails():
    r = check("https://x.example", fake({**GOOD, "/api/v1/health": (503, "")}), today="2026-12-26")
    assert not r.ok and any("health" in f for f in r.failures)


def test_missing_ui_or_short_plan_fails():
    r = check("https://x.example", fake({**GOOD, "/app/": (404, "")}), today="2026-12-26")
    assert any("/app/" in f for f in r.failures)
    short = json.dumps({"days": [{}] * 3, "notes": [], "community": [], "data_freshness": {}, "disclaimer": "x"})
    r = check("https://x.example", fake({**GOOD, "/api/v1/plan": (200, short)}), today="2026-12-26")
    assert any("14 days" in f for f in r.failures)


def test_stale_feeds_are_a_warning_not_a_failure():
    stale = json.dumps({"days": [{}] * 14, "notes": ["stale_data"], "community": [{"level": 2, "stale": True}],
                        "data_freshness": {"cdc_wastewater": {"stale": True}}, "disclaimer": "Nadir is a planning"})
    r = check("https://x.example", fake({**GOOD, "/api/v1/plan": (200, stale)}), today="2026-12-26")
    assert r.ok and any("stale" in w for w in r.warnings)


def test_trailing_slash_in_base_url_is_ok():
    assert check("https://x.example/", fake(GOOD), today="2026-12-26").ok
