"""Record live public-feed responses as test fixtures. Run: uv run python scripts/record_fixtures.py"""
from pathlib import Path

import httpx

OUT = Path(__file__).resolve().parent.parent / "tests" / "fixtures"
GEO = "https://geocoding-api.open-meteo.com/v1/search"
FC = "https://api.open-meteo.com/v1/forecast"
CDC = "https://data.cdc.gov/resource/atcp-73re.json"
FLU = "https://xmart-api-public.who.int/FLUMART/VIW_FNT"
PLACES = {"philadelphia": (39.95, -75.16), "delhi": (28.65, 77.23)}


def save(name: str, text: str) -> None:
    (OUT / name).write_text(text, encoding="utf-8")
    print(name, len(text))


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    with httpx.Client(timeout=60) as c:
        for name, q in {"geocode_19104": "19104", "geocode_delhi": "Delhi", "geocode_empty": "zzzzqqxx"}.items():
            save(f"{name}.json", c.get(GEO, params={"name": q, "count": 1, "language": "en", "format": "json"}).text)
        for name, (lat, lon) in PLACES.items():
            p = {"latitude": lat, "longitude": lon, "daily": "temperature_2m_min,temperature_2m_max,precipitation_sum",
                 "forecast_days": 16, "timezone": "auto"}
            save(f"forecast_{name}.json", c.get(FC, params=p).text)
        for name, state in {"cdc_pa": "Pennsylvania", "cdc_empty": "Nowhere"}.items():
            p = {"$where": f"state_territory='{state}' AND week_end > '2026-11-01T00:00:00'", "$limit": 5000}
            save(f"{name}.json", c.get(CDC, params=p).text)
        for name, iso in {"flunet_in": "IN", "flunet_empty": "ZZ"}.items():
            p = {"$format": "csv", "$filter": f"ISO2 eq '{iso}' and ISO_WEEKSTARTDATE ge 2025-11-01"}
            save(f"{name}.csv", c.get(FLU, params=p).text)


if __name__ == "__main__":
    main()
