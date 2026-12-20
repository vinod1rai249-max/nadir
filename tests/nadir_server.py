"""Run the real app with offline fixture feeds for Playwright (server clock pinned to 2026-12-26)."""

import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import uvicorn

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from nadir_planner.api.main import create_app
from nadir_planner.config.settings import Settings
from nadir_planner.data_sources.cache import FeedCache
from tests.fixture_clients import PINNED_NOW, make_clients


def build_app(data_dir: Path):
    settings = Settings(data_dir=data_dir)
    clock = lambda: PINNED_NOW
    cache = FeedCache(settings.data_dir, settings.snapshot_dir, clock)
    return create_app(settings, clock=clock, clients=make_clients(cache))


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    with TemporaryDirectory(prefix="nadir-e2e-") as temporary:
        uvicorn.run(build_app(Path(temporary) / "data"), host="127.0.0.1", port=port, log_level="warning")


if __name__ == "__main__":
    main()
