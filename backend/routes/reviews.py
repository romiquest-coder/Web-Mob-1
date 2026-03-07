from fastapi import APIRouter, Request
from pydantic import BaseModel
from typing import Optional
import uuid
from datetime import datetime, timezone
from routes.auth import get_user_from_request

router = APIRouter(prefix="/reviews")


class ReviewIn(BaseModel):
    restaurant_name: str
    restaurant_location: Optional[str] = ""
    rating: int          # 1-5
    comment: str
    dish_name: Optional[str] = ""
    images: Optional[list] = []


@router.post("")
async def create_review(review: ReviewIn, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db

    doc = {
        "review_id": f"rev_{uuid.uuid4().hex[:12]}",
        "user_id": user["user_id"],
        "user_name": user.get("name", "Foodie"),
        "user_avatar": user.get("picture"),
        "restaurant_name": review.restaurant_name.strip(),
        "restaurant_location": review.restaurant_location.strip(),
        "rating": max(1, min(5, review.rating)),
        "comment": review.comment.strip(),
        "dish_name": review.dish_name.strip(),
        "images": review.images,
        "helpful_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.reviews.insert_one(doc)

    # Award points for review
    try:
        from routes.points import award_points
        await award_points(db, user["user_id"], 15, "review", f"Reviewed {review.restaurant_name}")
    except Exception:
        pass

    return {k: v for k, v in doc.items() if k != "_id"}


@router.get("/mine")
async def get_my_reviews(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    docs = await db.reviews.find(
        {"user_id": user["user_id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    return {"reviews": docs}


@router.get("/restaurant")
async def get_restaurant_reviews(request: Request, name: str, limit: int = 10):
    db = request.app.state.db
    import re
    docs = await db.reviews.find(
        {"restaurant_name": {"$regex": re.escape(name), "$options": "i"}}, {"_id": 0}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    avg = sum(d["rating"] for d in docs) / len(docs) if docs else 0
    return {"reviews": docs, "average_rating": round(avg, 1), "count": len(docs)}


@router.post("/{review_id}/helpful")
async def mark_helpful(review_id: str, request: Request):
    db = request.app.state.db
    await db.reviews.update_one({"review_id": review_id}, {"$inc": {"helpful_count": 1}})
    return {"ok": True}
