import json
import logging

from fastapi.testclient import TestClient

from nadir_planner.api.main import create_app
from nadir_planner.config.settings import Settings, get_settings, load_regimens
from nadir_planner.logger.custom_logger import get_logger


def test_settings_defaults():
    s = Settings()
    assert s.data_dir.name == "data"
    assert s.http_timeout_s == 10


def test_get_settings_cached():
    assert get_settings() is get_settings()


def test_regimens_loaded():
    r = load_regimens()
    assert set(r) == {"ac", "docetaxel", "paclitaxel", "other"}
    windows = {k: (v.nadir_start_day, v.nadir_end_day) for k, v in r.items()}
    assert windows == {"ac": (10, 14), "docetaxel": (5, 10), "paclitaxel": (9, 13), "other": (7, 12)}
    assert all(v.cycle_length_days == 21 and v.source_id for v in r.values())


def test_health_ok():
    body = TestClient(create_app()).get("/api/v1/health").json()
    assert body["status"] == "ok"


def test_logger_json(capsys):
    log = get_logger("t")
    log.info("request", path="/api/v1/plan", status=200, duration_ms=3)
    out = capsys.readouterr().out + capsys.readouterr().err
    rec = json.loads(out.strip().splitlines()[-1])
    assert rec["path"] == "/api/v1/plan"
    assert "body" not in rec
    assert logging  # logging configured without raising


def test_dockerfile_pins_base_images():
    from pathlib import Path

    text = (Path(__file__).parent.parent / "Dockerfile").read_text(encoding="utf-8")
    for line in text.splitlines():
        if line.startswith("FROM ") or "--from=ghcr.io" in line:
            assert ":latest" not in line, line
    assert "ghcr.io/astral-sh/uv:" in text
