"""
Direct Messaging — Real-time private chat between users
Uses WebSocket rooms for live delivery + MongoDB for persistence.
Endpoints:
  GET  /api/dm/conversations       — List user's conversations
  GET  /api/dm/messages/{user_id}  — Get message history with a user
  POST /api/dm/send                — Send a message (also pushes via WebSocket)
  PUT  /api/dm/read/{user_id}      — Mark conversation as read
"""
import os
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Request, HTTPException, Query
from pydantic import BaseModel
from typing import Optional
from routes.auth import get_user_from_request

router = APIRouter()


class SendMessageRequest(BaseModel):
    to_user_id: str
    text: str
    image_url: Optional[str] = None


def _dm_room(u1: str, u2: str) -> str:
    return f"dm_{'_'.join(sorted([u1, u2]))}"


@router.get("/conversations")
async def list_conversations(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    uid = user["user_id"]

    convos = await db.dm_conversations.find(
        {"participants": uid}, {"_id": 0}
    ).sort("last_message_at", -1).to_list(50)

    for c in convos:
        other_id = [p for p in c.get("participants", []) if p != uid]
        if other_id:
            other = await db.users.find_one({"user_id": other_id[0]}, {"_id": 0, "password_hash": 0})
            c["other_user"] = {"user_id": other_id[0], "name": other.get("name", "Foodie") if other else "Foodie", "picture": other.get("picture") if other else None}
        c["unread"] = c.get("unread_by", {}).get(uid, 0)

    return {"conversations": convos}


@router.get("/messages/{other_user_id}")
async def get_messages(other_user_id: str, request: Request, limit: int = Query(50, le=200), before: Optional[str] = None):
    user = await get_user_from_request(request)
    db = request.app.state.db
    uid = user["user_id"]
    room = _dm_room(uid, other_user_id)

    query = {"room": room}
    if before:
        query["created_at"] = {"$lt": before}

    msgs = await db.dm_messages.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    msgs.reverse()

    # Mark as read
    await db.dm_conversations.update_one(
        {"room": room}, {"$set": {f"unread_by.{uid}": 0}}
    )

    return {"messages": msgs, "room": room}


@router.post("/send")
async def send_message(req: SendMessageRequest, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    uid = user["user_id"]
    now = datetime.now(timezone.utc).isoformat()
    room = _dm_room(uid, req.to_user_id)

    msg = {
        "message_id": f"msg_{uuid.uuid4().hex[:12]}",
        "room": room,
        "from_user_id": uid,
        "from_user_name": user.get("name", "Foodie"),
        "from_user_avatar": user.get("picture"),
        "to_user_id": req.to_user_id,
        "text": req.text.strip(),
        "image_url": req.image_url,
        "created_at": now,
        "read": False,
    }
    await db.dm_messages.insert_one(msg.copy())

    # Upsert conversation
    await db.dm_conversations.update_one(
        {"room": room},
        {"$set": {
            "room": room,
            "participants": sorted([uid, req.to_user_id]),
            "last_message": req.text.strip()[:100],
            "last_message_at": now,
            "last_sender_id": uid,
        }, "$inc": {f"unread_by.{req.to_user_id}": 1}},
        upsert=True,
    )

    # Push via WebSocket
    try:
        from services.websocket_manager import manager
        await manager.send_to_user(req.to_user_id, {
            "type": "dm",
            "message": {k: v for k, v in msg.items() if k != "_id"},
        })
    except Exception:
        pass

    return {k: v for k, v in msg.items() if k != "_id"}


@router.put("/read/{other_user_id}")
async def mark_read(other_user_id: str, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    uid = user["user_id"]
    room = _dm_room(uid, other_user_id)
    await db.dm_conversations.update_one({"room": room}, {"$set": {f"unread_by.{uid}": 0}})
    await db.dm_messages.update_many({"room": room, "to_user_id": uid, "read": False}, {"$set": {"read": True}})
    return {"status": "ok"}
