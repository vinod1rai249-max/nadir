"""Open-Meteo geocoding and 16-day forecast, behind the feed cache."""
from __future__ import annotations

import re
from datetime import date

import httpx
from pydantic import BaseModel

from nadir_planner.config.settings import load_config
from nadir_planner.data_sources.cache import CacheResult, FeedCache

GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"


class LocationNotFound(Exception):
    pass


class GeocodeUnavailable(Exception):
    """Geocoding feed failed and nothing was cached for this query."""


class Location(BaseModel):
    name: str
    admin1: str | None = None
    country_code: str
    country: str | None = None
    lat: float
    lon: float
    timezone: str


class WeatherDay(BaseModel):
    date: date
    temp_min_c: float
    temp_max_c: float
    precip_mm: float


def slug(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")


class OpenMeteoClient:
    def __init__(self, http: httpx.Client, cache: FeedCache, ttls: dict | None = None):
        self.http = http
        self.cache = cache
        self.ttls = ttls or load_config()["cache_ttl_s"]

    def geocode(self, query: str) -> Location | None:
        query = query.strip()

        is_zip = bool(re.fullmatch(r"\d{5}", query))

        def fetch():
            r = self.http.get(GEOCODE_URL, params={"name": query, "count": 10 if is_zip else 1,
                                                  "language": "en", "format": "json"})
            r.raise_for_status()
            return r.json()

        res = self.cache.get_or_fetch(
            "geocode", query.lower(), self.ttls["geocode"], fetch, snapshot_key=f"geocode_{slug(query)}"
        )
        if res.missing:
            raise GeocodeUnavailable
        results = (res.value or {}).get("results") or []
        if not results:
            return None
        # a bare 5-digit query is a US ZIP: prefer a US match over a more populous foreign place
        r = next((x for x in results if is_zip and x.get("country_code") == "US"), results[0])
        return Location(
            name=r["name"], admin1=r.get("admin1"), country_code=r["country_code"], country=r.get("country"),
            lat=r["latitude"], lon=r["longitude"], timezone=r.get("timezone", "UTC"),
        )

    def forecast(self, loc: Location) -> list[WeatherDay]:
        return self.forecast_result(loc)[0]

    def forecast_result(self, loc: Location) -> tuple[list[WeatherDay], CacheResult]:
        def fetch():
            r = self.http.get(FORECAST_URL, params={
                "latitude": loc.lat, "longitude": loc.lon, "timezone": "auto", "forecast_days": 16,
                "daily": "temperature_2m_min,temperature_2m_max,precipitation_sum",
            })
            r.raise_for_status()
            return r.json()

        res = self.cache.get_or_fetch(
            "forecast", f"{loc.lat:.2f},{loc.lon:.2f}", self.ttls["forecast"], fetch,
            snapshot_key=f"forecast_{slug(loc.name)}",
        )
        return (self.parse_forecast(res.value) if res.value else []), res

    @staticmethod
    def parse_forecast(raw: dict) -> list[WeatherDay]:
        d = raw["daily"]
        days = []
        for t, lo, hi, p in zip(
            d["time"], d["temperature_2m_min"], d["temperature_2m_max"], d["precipitation_sum"], strict=True
        ):
            if lo is None or hi is None:
                continue
            days.append(WeatherDay(date=date.fromisoformat(t), temp_min_c=lo, temp_max_c=hi, precip_mm=p or 0.0))
        return days
