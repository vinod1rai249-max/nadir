"""Fixture-backed feed clients (no network). Shared by API tests and tests/nadir_server.py."""
from __future__ import annotations

from datetime import UTC, datetime
from pathlib import Path

import httpx

from nadir_planner.api.dependencies import Clients
from nadir_planner.data_sources.cache import FeedCache
from nadir_planner.data_sources.cdc_wastewater import CdcWastewaterClient
from nadir_planner.data_sources.open_meteo import OpenMeteoClient
from nadir_planner.data_sources.who_flunet import WhoFluNetClient

FIX = Path(__file__).parent / "fixtures"
PINNED_NOW = datetime(2026, 12, 26, 12, 0, tzinfo=UTC)


def fx(name: str) -> str:
    return (FIX / name).read_text(encoding="utf-8")


def handler(req: httpx.Request) -> httpx.Response:
    host, params = req.url.host, req.url.params
    if "geocoding" in host and params["name"].strip().lower() == "nodata":
        # a place whose country FluNet has no rows for: exercises "No recent data" + manual flu level
        return httpx.Response(200, json={"results": [{
            "name": "Nodata", "latitude": 10.0, "longitude": 10.0, "country_code": "ZZ", "country": "Zedland",
            "timezone": "Europe/London"}]})
    if "geocoding" in host:
        name = {"19104": "geocode_19104", "philadelphia": "geocode_19104", "delhi": "geocode_delhi"}.get(
            params["name"].strip().lower(), "geocode_empty")
        return httpx.Response(200, text=fx(f"{name}.json"))
    if "api.open-meteo" in host:
        return httpx.Response(200, text=fx("forecast_philadelphia.json" if float(params["latitude"]) > 35
                                           else "forecast_delhi.json"))
    if "data.cdc.gov" in host:
        return httpx.Response(200, text=fx("cdc_pa.json" if "Pennsylvania" in params["$where"] else "cdc_empty.json"))
    if "who.int" in host:
        return httpx.Response(200, text=fx("flunet_in.csv" if "'IN'" in params["$filter"] else "flunet_empty.csv"))
    return httpx.Response(404)


def make_clients(cache: FeedCache, transport: httpx.BaseTransport | None = None) -> Clients:
    http = httpx.Client(transport=transport or httpx.MockTransport(handler))
    return Clients(meteo=OpenMeteoClient(http, cache), cdc=CdcWastewaterClient(http, cache),
                   flunet=WhoFluNetClient(http, cache))


def down_transport() -> httpx.MockTransport:
    def boom(req: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("feeds down")

    return httpx.MockTransport(boom)
