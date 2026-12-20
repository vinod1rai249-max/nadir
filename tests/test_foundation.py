import json
import logging

from fastapi.testclient import TestClient

from nadir_planner.api.main import create_app
from nadir_planner.config.settings import Settings, get_settings, load_regimens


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


def test_custom_logger_writes_json_to_console_and_file(tmp_path, monkeypatch, caplog):
    from nadir_planner.logger import CustomLogger

    monkeypatch.chdir(tmp_path)
    caplog.set_level(logging.INFO)
    cl = CustomLogger(log_dir="logs")
    cl.get_logger("t").info("request", path="/api/v1/plan", status=200, duration_ms=3)
    rec = json.loads(next(r.getMessage() for r in caplog.records if "/api/v1/plan" in r.getMessage()))
    assert rec["path"] == "/api/v1/plan" and rec["event"] == "request" and rec["level"] == "info"
    assert "body" not in rec
    log_files = list((tmp_path / "logs").glob("*.log"))
    assert len(log_files) == 1  # timestamped file created next to the console handler


def test_global_logger_exists():
    from nadir_planner.logger import GLOBAL_LOGGER

    assert hasattr(GLOBAL_LOGGER, "info") and hasattr(GLOBAL_LOGGER, "error")


def test_responses_carry_a_request_id(client_factory=None):
    c = TestClient(create_app())
    r = c.get("/api/v1/health")
    assert len(r.headers["X-Request-ID"]) == 36


def test_unexpected_error_is_logged_by_type_and_returns_a_generic_500(caplog):
    caplog.set_level(logging.INFO)
    app = create_app()

    def boom(req):
        raise RuntimeError("secret-internal-detail")

    app.state.service.build = boom
    c = TestClient(app, raise_server_exceptions=False)
    payload = {"regimen_id": "ac", "last_infusion": "2026-12-20", "cycle_length_days": 21,
               "location": "19104", "start_date": "2026-12-26"}
    r = c.post("/api/v1/plan", json=payload)
    assert r.status_code == 500 and r.json() == {"detail": "The request could not be completed."}
    assert len(r.headers["X-Request-ID"]) == 36
    assert "secret-internal-detail" not in r.text
    out = caplog.text
    assert "RuntimeError" in out and "secret-internal-detail" not in out and "19104" not in out


def test_dockerfile_pins_base_images():
    from pathlib import Path

    text = (Path(__file__).parent.parent / "Dockerfile").read_text(encoding="utf-8")
    for line in text.splitlines():
        if line.startswith("FROM ") or "--from=ghcr.io" in line:
            assert ":latest" not in line, line
    assert "ghcr.io/astral-sh/uv:" in text
