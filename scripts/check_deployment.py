"""Check a running Nadir deployment end to end (use it before judging and on Jan 5 after warming the URL).

    uv run python scripts/check_deployment.py https://<your-service>.onrender.com

Exit code 0 = healthy. Stale feed data is a warning, not a failure: the app still works from snapshots.
"""
from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import date, timedelta

Fetch = Callable[..., tuple[int, str]]


@dataclass
class Result:
    failures: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)

    @property
    def ok(self) -> bool:
        return not self.failures


def http_fetch(url: str, data: bytes | None = None) -> tuple[int, str]:
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"} if data else {})
    try:
        with urllib.request.urlopen(req, timeout=90) as r:  # the first request can wake a sleeping free instance
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, ""
    except (urllib.error.URLError, TimeoutError, OSError):
        return 0, ""


def check(base_url: str, fetch: Fetch = http_fetch, today: str | None = None) -> Result:
    base = base_url.rstrip("/")
    today = today or date.today().isoformat()
    res = Result()

    status, body = fetch(f"{base}/api/v1/health")
    try:
        health_ok = status == 200 and json.loads(body).get("status") == "ok"
    except ValueError:
        health_ok = False
    if not health_ok:
        res.failures.append(f"health check failed (status {status})")

    status, body = fetch(f"{base}/app/")
    if status != 200 or "Nadir" not in body:
        res.failures.append(f"/app/ did not serve the UI (status {status})")

    demo = {"regimen_id": "ac", "last_infusion": (date.fromisoformat(today) - timedelta(days=6)).isoformat(),
            "cycle_length_days": 21, "location": "19104", "start_date": today, "gcsf": False}
    status, body = fetch(f"{base}/api/v1/plan", json.dumps(demo).encode())
    if status != 200:
        res.failures.append(f"demo plan request failed (status {status})")
        return res
    try:
        plan = json.loads(body)
    except ValueError:
        res.failures.append("demo plan response was not JSON")
        return res
    if len(plan.get("days", [])) != 14:
        res.failures.append("demo plan did not return 14 days")
    if not str(plan.get("disclaimer", "")).startswith("Nadir is a planning"):
        res.failures.append("demo plan is missing the disclaimer")
    if "stale_data" in plan.get("notes", []) or any(f.get("stale") for f in plan.get("data_freshness", {}).values()):
        res.warnings.append("some feed data is stale (served from cache or snapshot); check the feeds")
    return res


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    result = check(sys.argv[1])
    for w in result.warnings:
        print("WARNING:", w)
    for f in result.failures:
        print("FAIL:", f)
    print("OK" if result.ok else "NOT OK")
    return 0 if result.ok else 1


if __name__ == "__main__":
    sys.exit(main())
