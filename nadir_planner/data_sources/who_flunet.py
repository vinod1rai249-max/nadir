"""WHO FluNet weekly influenza detections per country (public CSV)."""
from __future__ import annotations

import csv
import io
from collections import defaultdict
from datetime import date, timedelta

import httpx
from pydantic import BaseModel

from nadir_planner.config.settings import load_config
from nadir_planner.data_sources.cache import CacheResult, FeedCache

URL = "https://xmart-api-public.who.int/FLUMART/VIW_FNT"


class FluWeek(BaseModel):
    country_code: str
    week_end: date
    inf_all: int
    spec_processed: int


def _int(v: str | None) -> int:
    try:
        return int(float(v)) if v not in (None, "") else 0
    except ValueError:
        return 0


class WhoFluNetClient:
    def __init__(self, http: httpx.Client, cache: FeedCache, ttl_s: int | None = None, lookback_weeks: int = 60):
        self.http = http
        self.cache = cache
        self.ttl_s = ttl_s if ttl_s is not None else load_config()["cache_ttl_s"]["flunet"]
        self.lookback_weeks = lookback_weeks

    def country_weeks(self, iso2: str) -> tuple[list[FluWeek], CacheResult]:
        iso2 = iso2.upper()
        since = (self.cache.clock().date() - timedelta(weeks=self.lookback_weeks)).isoformat()

        def fetch() -> str:
            r = self.http.get(URL, params={
                "$format": "csv",
                "$filter": f"ISO2 eq '{iso2}' and ISO_WEEKSTARTDATE ge {since}",
            })
            r.raise_for_status()
            return r.text

        res = self.cache.get_or_fetch(
            "flunet", iso2, self.ttl_s, fetch, snapshot_key=f"flunet_{iso2.lower()}"
        )
        return (self.parse(res.value) if res.value else []), res

    @staticmethod
    def parse(text: str) -> list[FluWeek]:
        sums: dict[tuple[str, date], list[int]] = defaultdict(lambda: [0, 0])
        for row in csv.DictReader(io.StringIO(text)):
            try:
                start = date.fromisoformat(row["ISO_WEEKSTARTDATE"][:10])
                iso = row["ISO2"]
            except (KeyError, ValueError, TypeError):
                continue
            acc = sums[(iso, start + timedelta(days=6))]
            acc[0] += _int(row.get("INF_ALL"))
            acc[1] += _int(row.get("SPEC_PROCESSED_NB"))
        return [FluWeek(country_code=c, week_end=we, inf_all=a, spec_processed=s)
                for (c, we), (a, s) in sorted(sums.items(), key=lambda kv: kv[0][1])]
