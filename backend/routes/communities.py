"""
Communities — Groups for specific diets, cuisines, food interests
Endpoints:
  POST /api/communities              — Create a community
  GET  /api/communities              — List communities (with search)
  GET  /api/communities/{id}         — Get community detail
  POST /api/communities/{id}/join    — Join a community
  POST /api/communities/{id}/leave   — Leave a community
  GET  /api/communities/{id}/posts   — Get community posts
  POST /api/communities/{id}/post    — Post to a community
"""
import os
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Request, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, List
from routes.auth import get_user_from_request

router = APIRouter()

CATEGORIES = ["Vegan", "Keto", "Halal", "Gluten-Free", "Italian", "Japanese",
              "Thai", "Mexican", "BBQ", "Desserts", "Street Food", "Home Cooking",
              "Fine Dining", "Budget Eats", "Late Night", "Brunch", "General"]


class CommunityCreate(BaseModel):
    name: str
    description: str
    category: str
    city: Optional[str] = ""
    is_private: bool = False


class CommunityPost(BaseModel):
    text: str
    image_url: Optional[str] = None


@router.post("")
async def create_community(req: CommunityCreate, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db

    community = {
        "community_id": f"comm_{uuid.uuid4().hex[:10]}",
        "name": req.name.strip(),
        "description": req.description.strip(),
        "category": req.category if req.category in CATEGORIES else "General",
        "city": (req.city or "").lower(),
        "is_private": req.is_private,
        "created_by": user["user_id"],
        "creator_name": user.get("name", "Foodie"),
        "members": [user["user_id"]],
        "member_count": 1,
        "post_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.communities.insert_one(community.copy())
    return {k: v for k, v in community.items() if k != "_id"}


@router.get("")
async def list_communities(request: Request, q: str = "", category: str = "", city: str = "", limit: int = Query(20, le=50)):
    db = request.app.state.db
    query = {}
    if q:
        query["name"] = {"$regex": q, "$options": "i"}
    if category and category in CATEGORIES:
        query["category"] = category
    if city:
        query["city"] = {"$regex": city[:20], "$options": "i"}

    communities = await db.communities.find(query, {"_id": 0}).sort("member_count", -1).limit(limit).to_list(limit)

    # Check membership
    user_id = None
    try:
        user = await get_user_from_request(request)
        user_id = user["user_id"]
    except Exception:
        pass

    for c in communities:
        c["is_member"] = user_id in c.get("members", []) if user_id else False
        c.pop("members", None)  # Don't expose full member list

    return {"communities": communities, "categories": CATEGORIES}


@router.get("/{community_id}")
async def get_community(community_id: str, request: Request):
    db = request.app.state.db
    comm = await db.communities.find_one({"community_id": community_id}, {"_id": 0})
    if not comm:
        raise HTTPException(status_code=404, detail="Community not found")

    user_id = None
    try:
        user = await get_user_from_request(request)
        user_id = user["user_id"]
    except Exception:
        pass

    comm["is_member"] = user_id in comm.get("members", []) if user_id else False
    comm.pop("members", None)
    return comm


@router.post("/{community_id}/join")
async def join_community(community_id: str, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    result = await db.communities.update_one(
        {"community_id": community_id, "members": {"$ne": user["user_id"]}},
        {"$push": {"members": user["user_id"]}, "$inc": {"member_count": 1}}
    )
    if result.modified_count == 0:
        return {"status": "already_member"}
    return {"status": "joined"}


@router.post("/{community_id}/leave")
async def leave_community(community_id: str, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    await db.communities.update_one(
        {"community_id": community_id},
        {"$pull": {"members": user["user_id"]}, "$inc": {"member_count": -1}}
    )
    return {"status": "left"}


@router.get("/{community_id}/posts")
async def get_community_posts(community_id: str, request: Request, limit: int = Query(20, le=50)):
    db = request.app.state.db
    posts = await db.community_posts.find(
        {"community_id": community_id}, {"_id": 0}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    return {"posts": posts}


@router.post("/{community_id}/post")
async def create_community_post(community_id: str, req: CommunityPost, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db

    comm = await db.communities.find_one({"community_id": community_id})
    if not comm:
        raise HTTPException(status_code=404, detail="Community not found")
    if user["user_id"] not in comm.get("members", []):
        raise HTTPException(status_code=403, detail="Join the community first")

    post = {
        "post_id": f"cpost_{uuid.uuid4().hex[:10]}",
        "community_id": community_id,
        "user_id": user["user_id"],
        "user_name": user.get("name", "Foodie"),
        "user_avatar": user.get("picture"),
        "text": req.text.strip(),
        "image_url": req.image_url,
        "likes": 0,
        "comments": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.community_posts.insert_one(post.copy())
    await db.communities.update_one({"community_id": community_id}, {"$inc": {"post_count": 1}})
    return {k: v for k, v in post.items() if k != "_id"}
