from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional
import uuid
from datetime import datetime, timezone
from routes.auth import get_user_from_request

router = APIRouter(prefix="/business/content")


class BusinessContentIn(BaseModel):
    type: str            # "deal" | "event" | "venue_post"
    title: str
    description: Optional[str] = ""
    image: Optional[str] = ""
    city: Optional[str] = ""
    suburb: Optional[str] = ""
    # Deal-specific
    original_price: Optional[float] = None
    discount_price: Optional[float] = None
    discount_percent: Optional[int] = None
    valid_until: Optional[str] = None
    # Event-specific
    event_date: Optional[str] = None
    event_time: Optional[str] = None
    event_price: Optional[float] = 0
    event_location: Optional[str] = ""
    # Venue post
    highlight: Optional[str] = ""
    cta_text: Optional[str] = "Visit Us"
    tags: Optional[list] = []


async def _get_business(db, user_id: str):
    return await db.business_profiles.find_one(
        {"user_id": user_id, "status": "active"}, {"_id": 0}
    )


@router.post("")
async def create_content(data: BusinessContentIn, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db

    biz = await _get_business(db, user["user_id"])
    if not biz:
        raise HTTPException(status_code=403, detail="Active business subscription required to post content")

    if data.type not in ("deal", "event", "venue_post"):
        raise HTTPException(status_code=400, detail="type must be deal, event, or venue_post")

    doc = {
        "content_id": f"bc_{uuid.uuid4().hex[:12]}",
        "business_id": biz["business_id"],
        "user_id": user["user_id"],
        "business_name": biz.get("name", ""),
        "business_cover": biz.get("cover_image", ""),
        "business_cuisine": biz.get("cuisine", ""),
        "business_category": biz.get("category", ""),
        "city": data.city or biz.get("city", ""),
        "suburb": data.suburb or biz.get("suburb", ""),
        "is_featured": biz.get("is_featured", False),
        **data.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "active": True,
    }
    await db.business_content.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id"}


@router.get("")
async def get_content(
    request: Request,
    type: str = "",
    city: str = "",
    limit: int = 20,
):
    """Public endpoint — returns active business-posted content."""
    db = request.app.state.db
    query: dict = {"active": True}
    if type:
        query["type"] = type
    if city:
        import re
        query["city"] = {"$regex": re.escape(city.split(",")[0].strip()), "$options": "i"}

    docs = await db.business_content.find(query, {"_id": 0}).sort(
        [("is_featured", -1), ("created_at", -1)]
    ).limit(limit).to_list(limit)
    return {"content": docs}


@router.get("/mine")
async def get_my_content(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    docs = await db.business_content.find(
        {"user_id": user["user_id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    return {"content": docs}


@router.delete("/{content_id}")
async def delete_content(content_id: str, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    result = await db.business_content.delete_one({
        "content_id": content_id, "user_id": user["user_id"]
    })
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"deleted": True}
