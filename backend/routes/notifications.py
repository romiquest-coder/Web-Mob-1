from fastapi import APIRouter, Request
from pydantic import BaseModel
from typing import Optional
import uuid
from datetime import datetime, timezone
from routes.auth import get_user_from_request

router = APIRouter(prefix="/notifications")


async def create_notification(db, user_id: str, notif_type: str, actor_name: str, message: str, link: str = ""):
    """Internal helper — call this from other routes when events happen."""
    await db.notifications.insert_one({
        "notif_id": f"n_{uuid.uuid4().hex[:12]}",
        "user_id": user_id,
        "type": notif_type,       # "follow" | "like" | "comment" | "review" | "points"
        "actor_name": actor_name,
        "message": message,
        "link": link,
        "read": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })


@router.get("")
async def get_notifications(request: Request, limit: int = 20):
    user = await get_user_from_request(request)
    db = request.app.state.db
    docs = await db.notifications.find(
        {"user_id": user["user_id"]}, {"_id": 0}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    unread = sum(1 for d in docs if not d.get("read"))
    return {"notifications": docs, "unread_count": unread}


@router.put("/read")
async def mark_all_read(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    await db.notifications.update_many(
        {"user_id": user["user_id"], "read": False},
        {"$set": {"read": True}},
    )
    return {"ok": True}


@router.get("/unread-count")
async def get_unread_count(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    count = await db.notifications.count_documents({"user_id": user["user_id"], "read": False})
    return {"unread_count": count}
