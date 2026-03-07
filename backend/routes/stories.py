from fastapi import APIRouter, Request, UploadFile, File, Form, HTTPException
from typing import Optional
import uuid
import os
from datetime import datetime, timezone, timedelta
from routes.auth import get_user_from_request
from cloud_storage import upload_image

router = APIRouter(prefix="/stories")

STORY_TTL_HOURS = 24


async def _get_user_id(request: Request) -> Optional[str]:
    try:
        db = request.app.state.db
        token = request.cookies.get("session_token")
        if not token:
            auth = request.headers.get("Authorization", "")
            if auth.startswith("Bearer "):
                token = auth[7:]
        if not token:
            return None
        session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
        return session.get("user_id") if session else None
    except Exception:
        return None


@router.post("")
async def create_story(
    request: Request,
    caption: str = Form(default=""),
    image: UploadFile = File(...),
):
    """Create a 24-hour ephemeral food recipe/story (supports images + video)."""
    user = await get_user_from_request(request)
    db = request.app.state.db

    content = await image.read()
    filename = image.filename or "story.jpg"
    is_video = any(filename.lower().endswith(ext) for ext in ['.mp4', '.mov', '.webm', '.avi', '.m4v'])
    max_size = 100 * 1024 * 1024 if is_video else 10 * 1024 * 1024
    if len(content) > max_size:
        raise HTTPException(status_code=400, detail=f"File too large (max {max_size // 1024 // 1024}MB)")
    uploaded = await upload_image(content, filename, folder="stories")

    story_id = f"story_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    doc = {
        "story_id": story_id,
        "user_id": user["user_id"],
        "user_name": user.get("name", "Foodie"),
        "user_avatar": user.get("picture") or f"https://i.pravatar.cc/150?u={user['user_id']}",
        "image_url": uploaded["url"],
        "thumb_url": uploaded.get("thumb_url"),
        "media_type": uploaded.get("media_type", "video" if is_video else "image"),
        "caption": caption.strip(),
        "views": [],
        "reactions": [],
        "created_at": now.isoformat(),
        "expires_at": (now + timedelta(hours=STORY_TTL_HOURS)).isoformat(),
    }
    await db.stories.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id"}


@router.get("/feed")
async def get_stories_feed(request: Request, city: str = ""):
    """Get active stories grouped by user."""
    db = request.app.state.db
    now = datetime.now(timezone.utc).isoformat()
    viewer_id = await _get_user_id(request)

    query = {"expires_at": {"$gt": now}}
    stories = await db.stories.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)

    # Group by user
    user_stories = {}
    for s in stories:
        uid = s["user_id"]
        s["viewed"] = viewer_id in s.get("views", []) if viewer_id else False
        s["view_count"] = len(s.get("views", []))
        s["reaction_count"] = len(s.get("reactions", []))
        s.pop("views", None)
        s.pop("reactions", None)
        if uid not in user_stories:
            user_stories[uid] = {
                "user_id": uid,
                "user_name": s["user_name"],
                "user_avatar": s["user_avatar"],
                "has_unviewed": False,
                "stories": [],
            }
        user_stories[uid]["stories"].append(s)
        if not s["viewed"]:
            user_stories[uid]["has_unviewed"] = True

    # Sort: unviewed first, then by latest story
    groups = sorted(user_stories.values(), key=lambda g: (not g["has_unviewed"], g["stories"][0]["created_at"]), reverse=True)

    # Put current user's stories first
    if viewer_id:
        my = [g for g in groups if g["user_id"] == viewer_id]
        others = [g for g in groups if g["user_id"] != viewer_id]
        groups = my + others

    return {"story_groups": groups}


@router.post("/{story_id}/view")
async def view_story(story_id: str, request: Request):
    """Mark a story as viewed."""
    viewer_id = await _get_user_id(request)
    if not viewer_id:
        return {"viewed": False}
    db = request.app.state.db
    await db.stories.update_one(
        {"story_id": story_id},
        {"$addToSet": {"views": viewer_id}}
    )
    return {"viewed": True}


@router.post("/{story_id}/react")
async def react_to_story(story_id: str, request: Request):
    """Add a typed reaction to a story. Body: {"type": "star|foodlist|recipe|emoji", "value": "5" or emoji}"""
    viewer_id = await _get_user_id(request)
    if not viewer_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    db = request.app.state.db
    story = await db.stories.find_one({"story_id": story_id}, {"_id": 0, "reactions": 1, "user_id": 1})
    if not story:
        raise HTTPException(status_code=404, detail="Story not found")

    body = await request.json()
    reaction_type = body.get("type", "emoji")
    value = body.get("value", "")

    reaction = {
        "user_id": viewer_id,
        "type": reaction_type,
        "value": value,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    await db.stories.update_one(
        {"story_id": story_id},
        {"$push": {"reactions": reaction}}
    )

    # Notify story creator
    try:
        if story.get("user_id") != viewer_id:
            from routes.notifications import create_notification
            viewer = await db.users.find_one({"user_id": viewer_id}, {"_id": 0, "name": 1})
            name = viewer.get("name", "Someone") if viewer else "Someone"
            type_labels = {"star": "rated", "foodlist": "saved from", "recipe": "saved recipe from", "emoji": "reacted to"}
            label = type_labels.get(reaction_type, "reacted to")
            await create_notification(db, story["user_id"], "like", name, f"{name} {label} your story", "/foodie")
    except Exception:
        pass

    return {"reacted": True, "type": reaction_type}


@router.post("/{story_id}/tag")
async def tag_user_in_story(story_id: str, request: Request):
    """Tag a user in a story. Body: {"user_id": "user_xxx"}"""
    viewer_id = await _get_user_id(request)
    if not viewer_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    db = request.app.state.db
    story = await db.stories.find_one({"story_id": story_id}, {"_id": 0, "user_id": 1})
    if not story:
        raise HTTPException(status_code=404, detail="Story not found")

    body = await request.json()
    tagged_id = body.get("user_id", "")
    if not tagged_id:
        raise HTTPException(status_code=400, detail="user_id required")

    await db.stories.update_one(
        {"story_id": story_id},
        {"$addToSet": {"tagged_users": tagged_id}}
    )

    # Notify tagged user
    try:
        from routes.notifications import create_notification
        tagger = await db.users.find_one({"user_id": viewer_id}, {"_id": 0, "name": 1})
        name = tagger.get("name", "Someone") if tagger else "Someone"
        await create_notification(db, tagged_id, "comment", name, f"{name} tagged you in a food story", "/foodie")
    except Exception:
        pass

    return {"tagged": True, "user_id": tagged_id}
