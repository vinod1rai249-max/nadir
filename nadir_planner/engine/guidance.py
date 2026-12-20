"""Precaution keys per activity and rating, each linked to a source. Wording lives in i18n."""
from __future__ import annotations

from nadir_planner.schemas.plan import Activity, Rating, Reason


def precautions(activity: Activity, rating: Rating, guidance: dict) -> list[Reason]:
    items = guidance["guidance"][activity][rating]
    return [Reason(key=i["key"], source_id=i["source_id"]) for i in items]
