"""
Live Audio Spaces — Clubhouse-style cooking audio rooms
Endpoints:
  POST /api/spaces              — Create a space
  GET  /api/spaces              — List active spaces
  GET  /api/spaces/{id}         — Get space details
  POST /api/spaces/{id}/join    — Join a space
  POST /api/spaces/{id}/leave   — Leave a space
  POST /api/spaces/{id}/end     — End a space (host only)
WebSocket: /api/ws handles audio signaling via room-based messages
"""
import os
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Request, HTTPException, Query
from pydantic import BaseModel
from typing import Optional
from routes.auth import get_user_from_request

router = APIRouter()

SPACE_CATEGORIES = ["Cooking Live", "Recipe Walkthrough", "Food Chat", "AMA", "Taste Test", "Meal Prep", "General"]


class SpaceCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    category: str = "General"
    city: Optional[str] = ""


@router.post("")
async def create_space(req: SpaceCreate, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    now = datetime.now(timezone.utc)
    space = {
        "space_id": f"space_{uuid.uuid4().hex[:10]}",
        "title": req.title.strip(),
        "description": (req.description or "").strip(),
        "category": req.category if req.category in SPACE_CATEGORIES else "General",
        "city": (req.city or "").lower(),
        "host_id": user["user_id"],
        "host_name": user.get("name", "Foodie"),
        "host_avatar": user.get("picture"),
        "speakers": [{"user_id": user["user_id"], "name": user.get("name"), "avatar": user.get("picture"), "role": "host"}],
        "listeners": [],
        "speaker_count": 1,
        "listener_count": 0,
        "status": "live",
        "created_at": now.isoformat(),
    }
    await db.spaces.insert_one(space.copy())

    # Create WebSocket room
    try:
        from services.websocket_manager import manager
        await manager.broadcast_all({"type": "space_created", "space": {k: v for k, v in space.items() if k != "_id"}})
    except Exception:
        pass

    return {k: v for k, v in space.items() if k != "_id"}


@router.get("")
async def list_spaces(request: Request, city: str = "", limit: int = Query(20, le=50)):
    db = request.app.state.db
    query = {"status": "live"}
    if city:
        query["city"] = {"$regex": city[:20], "$options": "i"}
    spaces = await db.spaces.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return {"spaces": spaces, "categories": SPACE_CATEGORIES}


@router.get("/{space_id}")
async def get_space(space_id: str, request: Request):
    db = request.app.state.db
    space = await db.spaces.find_one({"space_id": space_id}, {"_id": 0})
    if not space:
        raise HTTPException(status_code=404, detail="Space not found")
    return space


@router.post("/{space_id}/join")
async def join_space(space_id: str, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    uid = user["user_id"]

    space = await db.spaces.find_one({"space_id": space_id})
    if not space or space["status"] != "live":
        raise HTTPException(status_code=404, detail="Space not active")

    listener = {"user_id": uid, "name": user.get("name"), "avatar": user.get("picture")}

    # Check if already in space
    all_ids = [s["user_id"] for s in space.get("speakers", [])] + [listener["user_id"] for listener in space.get("listeners", [])]
    if uid in all_ids:
        return {"status": "already_in_space"}

    await db.spaces.update_one(
        {"space_id": space_id},
        {"$push": {"listeners": listener}, "$inc": {"listener_count": 1}}
    )

    try:
        from services.websocket_manager import manager
        await manager.broadcast_to_room(f"space_{space_id}", {"type": "user_joined", "user": listener})
    except Exception:
        pass

    return {"status": "joined", "role": "listener"}


@router.post("/{space_id}/leave")
async def leave_space(space_id: str, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    uid = user["user_id"]
    await db.spaces.update_one(
        {"space_id": space_id},
        {"$pull": {"listeners": {"user_id": uid}, "speakers": {"user_id": uid}}, "$inc": {"listener_count": -1}}
    )
    return {"status": "left"}


@router.post("/{space_id}/end")
async def end_space(space_id: str, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    space = await db.spaces.find_one({"space_id": space_id})
    if not space:
        raise HTTPException(status_code=404, detail="Space not found")
    if space["host_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Only host can end the space")

    await db.spaces.update_one({"space_id": space_id}, {"$set": {"status": "ended"}})

    try:
        from services.websocket_manager import manager
        await manager.broadcast_to_room(f"space_{space_id}", {"type": "space_ended"})
    except Exception:
        pass

    return {"status": "ended"}
