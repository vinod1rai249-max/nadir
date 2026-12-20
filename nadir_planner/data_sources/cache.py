"""JSON file cache with the fallback order: fresh cache, live fetch, stale cache, snapshot, missing."""
from __future__ import annotations

import hashlib
import json
import os
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

from nadir_planner.logger import GLOBAL_LOGGER


@dataclass
class CacheResult:
    value: Any
    fetched_at: datetime | None
    from_cache: bool
    stale: bool
    missing: bool = False


class FeedCache:
    def __init__(
        self,
        data_dir: Path,
        snapshot_dir: Path,
        clock: Callable[[], datetime] = lambda: datetime.now(UTC),
    ):
        self.data_dir = Path(data_dir)
        self.snapshot_dir = Path(snapshot_dir)
        self.clock = clock
        # outcome counters per feed, for /api/v1/health: counts only, never queries or values
        self.stats: dict[str, dict[str, int]] = {}

    def _count(self, feed: str, outcome: str) -> None:
        counts = self.stats.setdefault(feed, {})
        counts[outcome] = counts.get(outcome, 0) + 1

    def _path(self, feed: str, key: str) -> Path:
        digest = hashlib.sha256(key.encode("utf-8")).hexdigest()[:32]
        return self.data_dir / feed / f"{digest}.json"

    @staticmethod
    def _read(path: Path) -> tuple[Any, datetime] | None:
        try:
            raw = json.loads(path.read_text(encoding="utf-8"))
            return raw["value"], datetime.fromisoformat(raw["fetched_at"])
        except (OSError, ValueError, KeyError, TypeError):
            return None

    def _write(self, path: Path, value: Any, at: datetime) -> None:
        try:
            path.parent.mkdir(parents=True, exist_ok=True)
            tmp = path.with_suffix(".tmp")
            tmp.write_text(json.dumps({"fetched_at": at.isoformat(), "value": value}), encoding="utf-8")
            os.replace(tmp, path)
        except OSError:
            GLOBAL_LOGGER.warning("cache_write_failed", feed=path.parent.name)

    def get_or_fetch(
        self,
        feed: str,
        key: str,
        ttl_s: int,
        fetch: Callable[[], Any],
        snapshot_key: str | None = None,
    ) -> CacheResult:
        now = self.clock()
        path = self._path(feed, key)
        cached = self._read(path)
        if cached and ttl_s > 0 and now - cached[1] < timedelta(seconds=ttl_s):
            self._count(feed, "cache_hit")
            return CacheResult(cached[0], cached[1], True, False)
        try:
            value = fetch()
        except Exception as exc:  # noqa: BLE001 - feed failures degrade, never raise
            GLOBAL_LOGGER.warning("feed_failed", feed=feed, error=type(exc).__name__)
        else:
            self._write(path, value, now)
            self._count(feed, "live")
            return CacheResult(value, now, False, False)
        if cached:
            self._count(feed, "stale_cache")
            return CacheResult(cached[0], cached[1], True, True)
        if snapshot_key:
            snap = self._read(self.snapshot_dir / f"{snapshot_key}.json")
            if snap:
                self._count(feed, "snapshot")
                return CacheResult(snap[0], snap[1], True, True)
        self._count(feed, "missing")
        return CacheResult(None, None, False, True, missing=True)
