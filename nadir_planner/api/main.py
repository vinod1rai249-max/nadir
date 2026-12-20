from __future__ import annotations

import time
from collections.abc import Callable
from datetime import datetime
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse

from nadir_planner import __version__
from nadir_planner.api.dependencies import Clients, build_clients, utc_now
from nadir_planner.api.routes.v1 import router as v1_router
from nadir_planner.api.services.plan_service import (
    LocationNotFoundError,
    PlanInputError,
    PlanService,
)
from nadir_planner.config.settings import Settings, get_settings, load_config, load_regimens
from nadir_planner.data_sources.open_meteo import GeocodeUnavailable
from nadir_planner.logger.custom_logger import get_logger

log = get_logger("api")


def _mount_frontend(app: FastAPI, dist: Path) -> None:
    index = dist / "index.html"
    if not index.exists():
        return
    root = dist.resolve()

    @app.get("/", include_in_schema=False)
    def root_redirect():
        return RedirectResponse("/app/")

    @app.get("/app/{path:path}", include_in_schema=False)
    def spa(path: str):
        target = (root / path).resolve()
        if path and target.is_file() and root in target.parents:
            return FileResponse(target)
        return FileResponse(index)


def create_app(
    settings: Settings | None = None,
    clock: Callable[[], datetime] = utc_now,
    clients: Clients | None = None,
) -> FastAPI:
    settings = settings or get_settings()
    app = FastAPI(title="Nadir", version=__version__)
    app.state.settings = settings
    app.state.service = PlanService(clients or build_clients(settings, clock), load_config(),
                                    load_regimens(), clock)

    @app.middleware("http")
    async def access_log(request: Request, call_next):
        start = time.perf_counter()
        response = await call_next(request)
        log.info("request", path=request.url.path, status=response.status_code,
                 duration_ms=round((time.perf_counter() - start) * 1000, 1))
        return response

    @app.exception_handler(LocationNotFoundError)
    async def _not_found(_: Request, __: LocationNotFoundError):
        return JSONResponse({"error": {"code": "location_not_found"}}, status_code=404)

    @app.exception_handler(GeocodeUnavailable)
    async def _geo_down(_: Request, __: GeocodeUnavailable):
        return JSONResponse({"error": {"code": "location_service_unavailable"}}, status_code=503)

    @app.exception_handler(PlanInputError)
    async def _bad_input(_: Request, exc: PlanInputError):
        return JSONResponse({"error": {"code": exc.code}}, status_code=422)

    app.include_router(v1_router)
    _mount_frontend(app, settings.frontend_dist)
    return app


app = create_app()
