"""
Food Challenges — Community challenges with leaderboards
Endpoints:
  POST /api/challenges              — Create a challenge
  GET  /api/challenges              — List active challenges
  POST /api/challenges/{id}/join    — Join a challenge
  POST /api/challenges/{id}/submit  — Submit entry (photo + notes)
  GET  /api/challenges/{id}         — Get challenge with entries + leaderboard
"""
import os
import uuid
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Request, HTTPException, Query
from pydantic import BaseModel
from typing import Optional
from routes.auth import get_user_from_request

router = APIRouter()


class ChallengeCreate(BaseModel):
    title: str
    description: str
    category: str = "General"
    duration_days: int = 7
    city: Optional[str] = ""


class ChallengeSubmit(BaseModel):
    photo_url: str
    notes: Optional[str] = ""


@router.post("")
async def create_challenge(req: ChallengeCreate, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    now = datetime.now(timezone.utc)
    challenge = {
        "challenge_id": f"ch_{uuid.uuid4().hex[:10]}",
        "title": req.title.strip(),
        "description": req.description.strip(),
        "category": req.category,
        "city": (req.city or "").lower(),
        "created_by": user["user_id"],
        "creator_name": user.get("name", "Foodie"),
        "participants": [user["user_id"]],
        "participant_count": 1,
        "entries": [],
        "entry_count": 0,
        "created_at": now.isoformat(),
        "ends_at": (now + timedelta(days=req.duration_days)).isoformat(),
        "active": True,
    }
    await db.challenges.insert_one(challenge.copy())
    return {k: v for k, v in challenge.items() if k != "_id"}


@router.get("")
async def list_challenges(request: Request, city: str = "", limit: int = Query(20, le=50)):
    db = request.app.state.db
    query = {"active": True}
    if city:
        query["city"] = {"$regex": city[:20], "$options": "i"}
    challenges = await db.challenges.find(query, {"_id": 0, "entries": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return {"challenges": challenges}


@router.get("/{challenge_id}")
async def get_challenge(challenge_id: str, request: Request):
    db = request.app.state.db
    ch = await db.challenges.find_one({"challenge_id": challenge_id}, {"_id": 0})
    if not ch:
        raise HTTPException(status_code=404, detail="Challenge not found")
    # Sort entries by likes for leaderboard
    entries = ch.get("entries", [])
    entries.sort(key=lambda e: e.get("likes", 0), reverse=True)
    ch["entries"] = entries
    ch["leaderboard"] = entries[:10]
    return ch


@router.post("/{challenge_id}/join")
async def join_challenge(challenge_id: str, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    result = await db.challenges.update_one(
        {"challenge_id": challenge_id, "participants": {"$ne": user["user_id"]}},
        {"$push": {"participants": user["user_id"]}, "$inc": {"participant_count": 1}}
    )
    return {"status": "joined" if result.modified_count else "already_joined"}


@router.post("/{challenge_id}/submit")
async def submit_entry(challenge_id: str, req: ChallengeSubmit, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    ch = await db.challenges.find_one({"challenge_id": challenge_id})
    if not ch:
        raise HTTPException(status_code=404, detail="Challenge not found")
    if user["user_id"] not in ch.get("participants", []):
        raise HTTPException(status_code=403, detail="Join the challenge first")

    entry = {
        "entry_id": f"entry_{uuid.uuid4().hex[:8]}",
        "user_id": user["user_id"],
        "user_name": user.get("name", "Foodie"),
        "user_avatar": user.get("picture"),
        "photo_url": req.photo_url,
        "notes": req.notes or "",
        "likes": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.challenges.update_one(
        {"challenge_id": challenge_id},
        {"$push": {"entries": entry}, "$inc": {"entry_count": 1}}
    )
    return entry
