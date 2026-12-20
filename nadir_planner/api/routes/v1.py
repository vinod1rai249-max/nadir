from fastapi import APIRouter, Request

from nadir_planner import __version__
from nadir_planner.api.models.request_models import PlanRequest
from nadir_planner.schemas.plan import PlanResponse, RegimenOut, SourceOut

router = APIRouter(prefix="/api/v1")
SOURCES_ACCESSED = "2026-12-20"


@router.post("/plan", response_model=PlanResponse)
def plan(req: PlanRequest, request: Request) -> PlanResponse:
    return request.app.state.service.build(req)


@router.get("/regimens", response_model=list[RegimenOut])
def regimens(request: Request) -> list[RegimenOut]:
    return [RegimenOut(id=r.id, label_key=r.label_key, default_cycle_length_days=r.cycle_length_days,
                       nadir_start_day=r.nadir_start_day, nadir_end_day=r.nadir_end_day, source_id=r.source_id)
            for r in request.app.state.service.regimens.values()]


@router.get("/sources", response_model=list[SourceOut])
def sources(request: Request) -> list[SourceOut]:
    cfg = request.app.state.service.cfg
    return [SourceOut(id=k, accessed=SOURCES_ACCESSED, **v) for k, v in cfg["sources"].items()]


@router.get("/health")
def health(request: Request) -> dict:
    service = request.app.state.service
    return {
        "status": "ok", "version": __version__, "feeds": dict(service.last_fetch),
        "feed_stats": {feed: dict(counts) for feed, counts in service.clients.meteo.cache.stats.items()},
    }
