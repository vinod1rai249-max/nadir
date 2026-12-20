from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime

import httpx

from nadir_planner.config.settings import Settings
from nadir_planner.data_sources.cache import FeedCache
from nadir_planner.data_sources.cdc_wastewater import CdcWastewaterClient
from nadir_planner.data_sources.open_meteo import OpenMeteoClient
from nadir_planner.data_sources.who_flunet import WhoFluNetClient


@dataclass
class Clients:
    meteo: OpenMeteoClient
    cdc: CdcWastewaterClient
    flunet: WhoFluNetClient


def utc_now() -> datetime:
    return datetime.now(UTC)


def build_clients(settings: Settings, clock: Callable[[], datetime] = utc_now) -> Clients:
    cache = FeedCache(settings.data_dir, settings.snapshot_dir, clock)
    http = httpx.Client(timeout=settings.http_timeout_s, follow_redirects=True)
    return Clients(OpenMeteoClient(http, cache), CdcWastewaterClient(http, cache), WhoFluNetClient(http, cache))
