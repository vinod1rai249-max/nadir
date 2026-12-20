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
