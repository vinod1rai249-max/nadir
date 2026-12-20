"""Wrap recorded fixtures as bundled last-good snapshots. Run: uv run python scripts/build_snapshots.py"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FIX = ROOT / "tests" / "fixtures"
SNAP = ROOT / "nadir_planner" / "data_sources" / "snapshots"
# snapshot key -> fixture file
MAP = {
    "geocode_19104": "geocode_19104.json",
    "geocode_philadelphia": "geocode_19104.json",
    "geocode_delhi": "geocode_delhi.json",
    "forecast_philadelphia": "forecast_philadelphia.json",
    "forecast_delhi": "forecast_delhi.json",
    "cdc_pennsylvania": "cdc_pa.json",
    "flunet_in": "flunet_in.csv",
}


def main() -> None:
    SNAP.mkdir(parents=True, exist_ok=True)
    for key, fname in MAP.items():
        src = FIX / fname
        if not src.exists():
            continue
        text = src.read_text(encoding="utf-8")
        value = json.loads(text) if fname.endswith(".json") else text
        fetched_at = "2026-12-20T12:00:00+00:00"
        (SNAP / f"{key}.json").write_text(json.dumps({"fetched_at": fetched_at, "value": value}), encoding="utf-8")
        print("snapshot", key)


if __name__ == "__main__":
    main()
