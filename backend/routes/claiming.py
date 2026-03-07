"""
Restaurant Claiming — Business owners claim and manage venue profiles
Endpoints:
  POST /api/claiming/request     — Submit claim request
  GET  /api/claiming/status      — Check claim status
  GET  /api/claiming/my-venues   — List claimed venues
"""
import os
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional
from routes.auth import get_user_from_request

router = APIRouter()


class ClaimRequest(BaseModel):
    place_id: str
    venue_name: str
    business_role: str = "owner"  # owner | manager | marketing
    verification_doc_url: Optional[str] = None
    phone: Optional[str] = None
    notes: Optional[str] = ""


@router.post("/request")
async def submit_claim(req: ClaimRequest, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db

    existing = await db.venue_claims.find_one({"place_id": req.place_id, "user_id": user["user_id"]})
    if existing:
        raise HTTPException(status_code=409, detail="Claim already submitted for this venue")

    claim = {
        "claim_id": f"claim_{uuid.uuid4().hex[:10]}",
        "user_id": user["user_id"],
        "user_name": user.get("name"),
        "user_email": user.get("email"),
        "place_id": req.place_id,
        "venue_name": req.venue_name,
        "business_role": req.business_role,
        "verification_doc_url": req.verification_doc_url,
        "phone": req.phone,
        "notes": req.notes,
        "status": "pending",  # pending | approved | rejected
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.venue_claims.insert_one(claim.copy())
    return {k: v for k, v in claim.items() if k != "_id"}


@router.get("/status")
async def check_claim_status(request: Request, place_id: str = ""):
    user = await get_user_from_request(request)
    db = request.app.state.db
    query = {"user_id": user["user_id"]}
    if place_id:
        query["place_id"] = place_id
    claims = await db.venue_claims.find(query, {"_id": 0}).to_list(20)
    return {"claims": claims}


@router.get("/my-venues")
async def my_claimed_venues(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    claims = await db.venue_claims.find(
        {"user_id": user["user_id"], "status": "approved"}, {"_id": 0}
    ).to_list(50)
    return {"venues": claims}
