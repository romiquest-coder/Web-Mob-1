from fastapi import APIRouter, Request
from routes.auth import get_user_from_request

router = APIRouter(prefix="/points")

LEVEL_THRESHOLDS = [
    (0,    "Food Curious",   "🌱"),
    (100,  "Foodie",         "🍴"),
    (500,  "Food Explorer",  "🌍"),
    (2000, "Food Legend",    "👑"),
]


def get_level(points: int):
    label, emoji = "Food Curious", "🌱"
    for threshold, lbl, emj in LEVEL_THRESHOLDS:
        if points >= threshold:
            label, emoji = lbl, emj
    return label, emoji


async def award_points(db, user_id: str, amount: int, action: str, description: str = ""):
    """Award points to a user and record the action. Call from other routes."""
    from datetime import datetime, timezone
    await db.user_points.update_one(
        {"user_id": user_id},
        {
            "$inc": {"total": amount},
            "$push": {
                "history": {
                    "$each": [{"action": action, "points": amount, "description": description,
                                "ts": datetime.now(timezone.utc).isoformat()}],
                    "$slice": -50,  # keep last 50 actions
                }
            },
        },
        upsert=True,
    )


@router.get("/balance")
async def get_balance(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    doc = await db.user_points.find_one({"user_id": user["user_id"]}, {"_id": 0})
    total = doc.get("total", 0) if doc else 0
    history = doc.get("history", []) if doc else []
    level, emoji = get_level(total)
    next_threshold = next((t for t, _, _ in LEVEL_THRESHOLDS if t > total), None)
    return {
        "total": total,
        "level": level,
        "level_emoji": emoji,
        "next_level_at": next_threshold,
        "history": list(reversed(history[-10:])),
    }
