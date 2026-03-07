from fastapi import APIRouter, Request
from datetime import datetime, timezone
from routes.auth import get_user_from_request
import logging

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/analytics")


@router.get("/business")
async def get_business_analytics(request: Request):
    """Return analytics for the current user's business listing."""
    user = await get_user_from_request(request)
    db = request.app.state.db

    biz = await db.business_profiles.find_one({"user_id": user["user_id"]}, {"_id": 0})
    if not biz:
        return {"views": 0, "clicks": 0, "enquiries": 0, "follows": 0, "this_week": []}

    analytics = biz.get("analytics", {})
    return {
        "views": analytics.get("views", 0),
        "clicks": analytics.get("clicks", 0),
        "enquiries": analytics.get("enquiries", 0),
        "weekly_views": analytics.get("weekly_views", [0] * 7),
        "top_referrers": analytics.get("top_referrers", ["Direct", "FoodQuest Feed"]),
    }


async def record_business_view(db, business_id: str):
    """Call this when a business listing is viewed."""
    try:
        await db.business_profiles.update_one(
            {"business_id": business_id},
            {
                "$inc": {"analytics.views": 1},
                "$set": {"analytics.last_viewed": datetime.now(timezone.utc).isoformat()},
            },
        )
    except Exception as e:
        logger.warning(f"Analytics record failed: {e}")
