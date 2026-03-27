import time
from collections import defaultdict
from typing import DefaultDict

from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user
from app.db.database import get_db
from app.db.models import User
from app.models.schemas import CampaignInput, GenerationResult
from app.services.orchestrator import orchestrate

router = APIRouter()

_rate_limit_store: DefaultDict[int, list[float]] = defaultdict(list)
_RATE_LIMIT_MAX = 10
_RATE_LIMIT_WINDOW = 60


def _check_rate_limit(user_id: int) -> None:
    now = time.monotonic()
    window_start = now - _RATE_LIMIT_WINDOW
    _rate_limit_store[user_id] = [t for t in _rate_limit_store[user_id] if t > window_start]
    if len(_rate_limit_store[user_id]) >= _RATE_LIMIT_MAX:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Maximum 10 requests per 60 seconds.",
        )
    _rate_limit_store[user_id].append(now)


@router.post("/generate", response_model=GenerationResult)
async def generate_banners(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> GenerationResult:
    raw = await request.json()
    # Accept both camelCase and snake_case
    if "campaignName" in raw and "campaign_name" not in raw:
        raw["campaign_name"] = raw.pop("campaignName")
    if "bannerDescription" in raw and "banner_description" not in raw:
        raw["banner_description"] = raw.pop("bannerDescription")
    body = CampaignInput.model_validate(raw)
    _check_rate_limit(current_user.id)
    return await orchestrate(body, current_user.id, db)
