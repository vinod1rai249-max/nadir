from fastapi import FastAPI

from nadir_planner import __version__
from nadir_planner.api.routes.v1 import router as v1_router
from nadir_planner.config.settings import Settings, get_settings


def create_app(settings: Settings | None = None) -> FastAPI:
    app = FastAPI(title="Nadir", version=__version__)
    app.state.settings = settings or get_settings()
    app.include_router(v1_router)
    return app


app = create_app()
