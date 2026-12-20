from fastapi import APIRouter

from nadir_planner import __version__

router = APIRouter(prefix="/api/v1")


@router.get("/health")
def health() -> dict:
    return {"status": "ok", "version": __version__, "feeds": {}}
