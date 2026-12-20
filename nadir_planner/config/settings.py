"""Typed settings and YAML config loading."""
from __future__ import annotations

from functools import lru_cache
from pathlib import Path

import yaml
from pydantic import BaseModel
from pydantic_settings import BaseSettings, SettingsConfigDict

PACKAGE_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = PACKAGE_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="NADIR_", env_file=".env", extra="ignore")

    data_dir: Path = REPO_ROOT / "data"
    frontend_dist: Path = REPO_ROOT / "frontend" / "dist"
    config_dir: Path = PACKAGE_DIR / "config"
    snapshot_dir: Path = PACKAGE_DIR / "data_sources" / "snapshots"
    http_timeout_s: float = 10


class Regimen(BaseModel):
    id: str
    label_key: str
    cycle_length_days: int
    nadir_start_day: int
    nadir_end_day: int
    source_id: str


@lru_cache
def get_settings() -> Settings:
    return Settings()


def _load_yaml(name: str, config_dir: Path | None = None) -> dict:
    path = (config_dir or get_settings().config_dir) / name
    return yaml.safe_load(path.read_text(encoding="utf-8"))


def load_config(config_dir: Path | None = None) -> dict:
    return _load_yaml("configuration.yaml", config_dir)


def load_guidance(config_dir: Path | None = None) -> dict:
    return _load_yaml("guidance.yaml", config_dir)


def load_regimens(config_dir: Path | None = None) -> dict[str, Regimen]:
    raw = _load_yaml("regimens.yaml", config_dir)["regimens"]
    return {r["id"]: Regimen(**r) for r in raw}
