"""
Friend Groups — Organize followed users into groups (Friends, Family, Foodies, etc.)
Endpoints:
  POST /api/groups              — Create a group
  GET  /api/groups              — List user's groups
  POST /api/groups/{id}/add     — Add a user to a group
  POST /api/groups/{id}/remove  — Remove a user from a group
  DELETE /api/groups/{id}       — Delete a group
"""
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional
from routes.auth import get_user_from_request

router = APIRouter()

DEFAULT_GROUPS = ["Friends", "Family", "Foodies", "Work", "Favorites"]


class GroupCreate(BaseModel):
    name: str
    icon: Optional[str] = ""  # emoji


class GroupMember(BaseModel):
    user_id: str


@router.post("")
async def create_group(req: GroupCreate, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db

    group = {
        "group_id": f"grp_{uuid.uuid4().hex[:10]}",
        "owner_id": user["user_id"],
        "name": req.name.strip(),
        "icon": req.icon or "",
        "members": [],
        "member_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.friend_groups.insert_one(group.copy())
    return {k: v for k, v in group.items() if k != "_id"}


@router.get("")
async def list_groups(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    groups = await db.friend_groups.find(
        {"owner_id": user["user_id"]}, {"_id": 0}
    ).sort("created_at", 1).to_list(50)

    # Enrich members with user info
    for g in groups:
        member_ids = g.get("members", [])
        if member_ids:
            users = await db.users.find(
                {"user_id": {"$in": member_ids}},
                {"_id": 0, "password_hash": 0, "user_id": 1, "name": 1, "picture": 1, "username": 1}
            ).to_list(100)
            g["member_details"] = users
        else:
            g["member_details"] = []

    return {"groups": groups, "default_names": DEFAULT_GROUPS}


@router.post("/{group_id}/add")
async def add_to_group(group_id: str, req: GroupMember, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db

    group = await db.friend_groups.find_one({"group_id": group_id, "owner_id": user["user_id"]})
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")

    if req.user_id in group.get("members", []):
        return {"status": "already_in_group"}

    await db.friend_groups.update_one(
        {"group_id": group_id},
        {"$push": {"members": req.user_id}, "$inc": {"member_count": 1}}
    )
    return {"status": "added"}


@router.post("/{group_id}/remove")
async def remove_from_group(group_id: str, req: GroupMember, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    await db.friend_groups.update_one(
        {"group_id": group_id, "owner_id": user["user_id"]},
        {"$pull": {"members": req.user_id}, "$inc": {"member_count": -1}}
    )
    return {"status": "removed"}


@router.delete("/{group_id}")
async def delete_group(group_id: str, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    result = await db.friend_groups.delete_one({"group_id": group_id, "owner_id": user["user_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Group not found")
    return {"status": "deleted"}
