from typing import Any, Optional

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user
from app.db.database import get_db
from app.db.models import CampaignHistory, User

router = APIRouter()


@router.get("/history")
async def get_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[dict[str, Any]]:
    result = await db.execute(
        select(CampaignHistory)
        .where(CampaignHistory.user_id == current_user.id)
        .order_by(CampaignHistory.created_at.desc())
    )
    rows = result.scalars().all()

    items = []
    for row in rows:
        thumbnail_url: Optional[str] = None
        if isinstance(row.images, list) and len(row.images) > 0:
            thumbnail_url = row.images[0]

        items.append({
            "id": row.id,
            "campaign_name": row.campaign_name,
            "platform": row.platform,
            "score": row.score,
            "created_at": row.created_at,
            "thumbnail_url": thumbnail_url,
        })

    return items
