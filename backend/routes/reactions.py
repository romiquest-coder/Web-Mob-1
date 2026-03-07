"""
Reactions — Fire/Drool/ChefKiss/Yum on posts and FoodCards
Extends existing likes system with typed reactions.
Endpoints:
  POST /api/reactions/toggle        — Add or remove a reaction
  GET  /api/reactions/{post_id}     — Get reactions for a post
  GET  /api/reactions/summary/{post_id} — Get reaction counts summary
"""
import os
from datetime import datetime, timezone
from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from routes.auth import get_user_from_request

router = APIRouter()

VALID_REACTIONS = ["fire", "drool", "chef_kiss", "yum", "heart", "100"]
REACTION_EMOJIS = {
    "fire": "🔥", "drool": "🤤", "chef_kiss": "😘👌",
    "yum": "😋", "heart": "❤️", "100": "💯",
}


class ReactionToggle(BaseModel):
    post_id: str
    reaction_type: str  # fire | drool | chef_kiss | yum | heart | 100


@router.post("/toggle")
async def toggle_reaction(req: ReactionToggle, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    uid = user["user_id"]

    if req.reaction_type not in VALID_REACTIONS:
        raise HTTPException(status_code=400, detail=f"Invalid reaction. Use: {', '.join(VALID_REACTIONS)}")

    existing = await db.reactions.find_one({
        "post_id": req.post_id, "user_id": uid, "reaction_type": req.reaction_type
    })

    if existing:
        await db.reactions.delete_one({"_id": existing["_id"]})
        action = "removed"
    else:
        await db.reactions.insert_one({
            "post_id": req.post_id,
            "user_id": uid,
            "user_name": user.get("name", "Foodie"),
            "reaction_type": req.reaction_type,
            "emoji": REACTION_EMOJIS.get(req.reaction_type, "🔥"),
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        action = "added"

    # Get updated counts
    counts = await _get_counts(db, req.post_id)

    # Push via WebSocket
    try:
        from services.websocket_manager import manager
        await manager.broadcast_all({
            "type": "reaction",
            "post_id": req.post_id,
            "reaction_type": req.reaction_type,
            "action": action,
            "counts": counts,
        })
    except Exception:
        pass

    return {"action": action, "reaction_type": req.reaction_type, "counts": counts}


async def _get_counts(db, post_id: str) -> dict:
    pipeline = [
        {"$match": {"post_id": post_id}},
        {"$group": {"_id": "$reaction_type", "count": {"$sum": 1}}},
    ]
    results = await db.reactions.aggregate(pipeline).to_list(20)
    counts = {r["_id"]: r["count"] for r in results}
    counts["total"] = sum(counts.values())
    return counts


@router.get("/{post_id}")
async def get_reactions(post_id: str, request: Request):
    db = request.app.state.db
    reactions = await db.reactions.find({"post_id": post_id}, {"_id": 0}).sort("created_at", -1).to_list(100)

    # Check viewer's reactions
    viewer_reactions = []
    try:
        user = await get_user_from_request(request)
        viewer_reactions = [r["reaction_type"] for r in reactions if r["user_id"] == user["user_id"]]
    except Exception:
        pass

    counts = await _get_counts(db, post_id)
    return {"reactions": reactions, "counts": counts, "viewer_reactions": viewer_reactions}


@router.get("/summary/{post_id}")
async def get_reaction_summary(post_id: str, request: Request):
    db = request.app.state.db
    counts = await _get_counts(db, post_id)
    return {"post_id": post_id, "counts": counts, "emojis": REACTION_EMOJIS}
