"""
Polls — Community food polls for meal decisions
Endpoints:
  POST /api/polls        — Create a poll
  GET  /api/polls        — List active polls
  POST /api/polls/{id}/vote — Vote on a poll option
  GET  /api/polls/{id}   — Get poll with results
"""
import os
import uuid
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Request, HTTPException, Query
from pydantic import BaseModel
from typing import List, Optional
from routes.auth import get_user_from_request

router = APIRouter()


class PollCreate(BaseModel):
    question: str
    options: List[str]  # 2-6 options
    duration_hours: int = 24
    city: Optional[str] = ""


class PollVote(BaseModel):
    option_index: int


@router.post("")
async def create_poll(req: PollCreate, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db

    if len(req.options) < 2 or len(req.options) > 6:
        raise HTTPException(status_code=400, detail="Polls need 2-6 options")

    now = datetime.now(timezone.utc)
    poll = {
        "poll_id": f"poll_{uuid.uuid4().hex[:10]}",
        "user_id": user["user_id"],
        "user_name": user.get("name", "Foodie"),
        "user_avatar": user.get("picture"),
        "question": req.question.strip(),
        "options": [{"text": o.strip(), "votes": 0, "voters": []} for o in req.options],
        "total_votes": 0,
        "city": (req.city or "").lower(),
        "created_at": now.isoformat(),
        "expires_at": (now + timedelta(hours=req.duration_hours)).isoformat(),
        "active": True,
    }
    await db.polls.insert_one(poll.copy())
    return {k: v for k, v in poll.items() if k != "_id"}


@router.get("")
async def list_polls(request: Request, city: str = "", limit: int = Query(20, le=50)):
    db = request.app.state.db
    now = datetime.now(timezone.utc).isoformat()
    query = {"active": True, "expires_at": {"$gt": now}}
    if city:
        query["city"] = {"$regex": city[:20], "$options": "i"}

    polls = await db.polls.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)

    # Check if current user voted
    user_id = None
    try:
        user = await get_user_from_request(request)
        user_id = user["user_id"]
    except Exception:
        pass

    for p in polls:
        p["viewer_voted"] = False
        p["viewer_vote_index"] = None
        if user_id:
            for i, opt in enumerate(p.get("options", [])):
                if user_id in opt.get("voters", []):
                    p["viewer_voted"] = True
                    p["viewer_vote_index"] = i
                    break
        # Hide voter lists from response
        for opt in p.get("options", []):
            opt.pop("voters", None)

    return {"polls": polls}


@router.post("/{poll_id}/vote")
async def vote_on_poll(poll_id: str, req: PollVote, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    user_id = user["user_id"]

    poll = await db.polls.find_one({"poll_id": poll_id})
    if not poll:
        raise HTTPException(status_code=404, detail="Poll not found")
    if poll.get("expires_at", "") < datetime.now(timezone.utc).isoformat():
        raise HTTPException(status_code=400, detail="Poll has expired")
    if req.option_index < 0 or req.option_index >= len(poll.get("options", [])):
        raise HTTPException(status_code=400, detail="Invalid option")

    # Check if already voted
    for opt in poll.get("options", []):
        if user_id in opt.get("voters", []):
            raise HTTPException(status_code=409, detail="Already voted")

    await db.polls.update_one(
        {"poll_id": poll_id},
        {
            "$inc": {f"options.{req.option_index}.votes": 1, "total_votes": 1},
            "$push": {f"options.{req.option_index}.voters": user_id},
        }
    )
    return {"status": "voted", "option_index": req.option_index}


@router.get("/{poll_id}")
async def get_poll(poll_id: str, request: Request):
    db = request.app.state.db
    poll = await db.polls.find_one({"poll_id": poll_id}, {"_id": 0})
    if not poll:
        raise HTTPException(status_code=404, detail="Poll not found")
    for opt in poll.get("options", []):
        opt.pop("voters", None)
    return poll
