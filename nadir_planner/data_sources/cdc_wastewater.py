"""CDC NWSS wastewater viral activity (Socrata dataset atcp-73re), per state."""
from __future__ import annotations

from datetime import date, timedelta
from typing import Literal

import httpx
from pydantic import BaseModel

from nadir_planner.config.settings import load_config
from nadir_planner.data_sources.cache import CacheResult, FeedCache
from nadir_planner.data_sources.open_meteo import slug

URL = "https://data.cdc.gov/resource/atcp-73re.json"
PATHOGENS = {"SARS-CoV-2": "covid", "Influenza A virus": "flu_a", "RSV": "rsv"}
Pathogen = Literal["covid", "flu_a", "rsv"]


class SiteReading(BaseModel):
    state: str
    pathogen: Pathogen
    site_wval: float
    week_end: date


class CdcWastewaterClient:
    def __init__(self, http: httpx.Client, cache: FeedCache, ttl_s: int | None = None, lookback_days: int = 35):
        self.http = http
        self.cache = cache
        self.ttl_s = ttl_s if ttl_s is not None else load_config()["cache_ttl_s"]["cdc"]
        self.lookback_days = lookback_days

    def state_readings(self, state_name: str) -> tuple[list[SiteReading], CacheResult]:
        since = (self.cache.clock().date() - timedelta(days=self.lookback_days)).isoformat()
        state = state_name.replace("'", "''")

        def fetch():
            r = self.http.get(URL, params={
                "$where": f"state_territory='{state}' AND week_end > '{since}T00:00:00'",
                "$limit": 5000,
            })
            r.raise_for_status()
            return r.json()

        res = self.cache.get_or_fetch(
            "cdc", state_name, self.ttl_s, fetch, snapshot_key=f"cdc_{slug(state_name)}"
        )
        return (self.parse(res.value) if res.value else []), res

    @staticmethod
    def parse(rows: list[dict]) -> list[SiteReading]:
        out = []
        for r in rows:
            pathogen = PATHOGENS.get(r.get("pathogen_target", ""))
            if not pathogen:
                continue
            try:
                out.append(SiteReading(
                    state=r["state_territory"], pathogen=pathogen, site_wval=float(r["site_wval"]),
                    week_end=date.fromisoformat(r["week_end"][:10]),
                ))
            except (KeyError, ValueError, TypeError):
                continue
        return out
