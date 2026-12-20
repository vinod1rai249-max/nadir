"""Offline server for Playwright: the real app, fixture-backed feeds, clock pinned to 2026-12-26.

Run from the repo root: uv run python tests/nadir_server.py [port]
"""
import sys
import tempfile
from pathlib import Path

import uvicorn

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from nadir_planner.api.main import create_app
from nadir_planner.config.settings import Settings
from nadir_planner.data_sources.cache import FeedCache
from tests.fixture_clients import PINNED_NOW, make_clients


def build_app():
    settings = Settings(data_dir=Path(tempfile.mkdtemp(prefix="nadir-e2e-")))
    clock = lambda: PINNED_NOW
    cache = FeedCache(settings.data_dir, settings.snapshot_dir, clock)
    return create_app(settings, clock=clock, clients=make_clients(cache))


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    uvicorn.run(build_app(), host="127.0.0.1", port=port, log_level="warning")
