"""
Referral Program — Invite friends, earn rewards/points
Endpoints:
  GET  /api/referrals/code     — Get user's referral code
  POST /api/referrals/redeem   — Redeem a referral code
  GET  /api/referrals/stats    — Get referral stats
"""
import os
import uuid
import hashlib
from datetime import datetime, timezone
from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from routes.auth import get_user_from_request

router = APIRouter()
REFERRAL_REWARD_POINTS = 100
REFEREE_BONUS_POINTS = 50


def _generate_code(user_id: str) -> str:
    h = hashlib.md5(user_id.encode()).hexdigest()[:6].upper()
    return f"FQ{h}"


@router.get("/code")
async def get_referral_code(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    uid = user["user_id"]

    ref = await db.referrals.find_one({"user_id": uid}, {"_id": 0})
    if not ref:
        code = _generate_code(uid)
        ref = {
            "user_id": uid,
            "code": code,
            "referred_users": [],
            "total_referred": 0,
            "total_points_earned": 0,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        await db.referrals.insert_one(ref.copy())

    share_url = f"{os.environ.get('FRONTEND_URL', 'https://foodquest.app')}?ref={ref['code']}"
    return {"code": ref["code"], "share_url": share_url, "total_referred": ref.get("total_referred", 0), "total_points_earned": ref.get("total_points_earned", 0)}


class RedeemRequest(BaseModel):
    code: str


@router.post("/redeem")
async def redeem_referral(req: RedeemRequest, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    uid = user["user_id"]

    # Check if already redeemed
    existing = await db.referral_redemptions.find_one({"redeemed_by": uid})
    if existing:
        raise HTTPException(status_code=409, detail="Already redeemed a referral code")

    # Find referrer
    ref = await db.referrals.find_one({"code": req.code.strip().upper()})
    if not ref:
        raise HTTPException(status_code=404, detail="Invalid referral code")
    if ref["user_id"] == uid:
        raise HTTPException(status_code=400, detail="Cannot use your own code")

    now = datetime.now(timezone.utc).isoformat()

    # Record redemption
    await db.referral_redemptions.insert_one({
        "code": req.code.strip().upper(),
        "referrer_id": ref["user_id"],
        "redeemed_by": uid,
        "redeemed_at": now,
    })

    # Award points to referrer
    await db.referrals.update_one(
        {"user_id": ref["user_id"]},
        {"$push": {"referred_users": uid}, "$inc": {"total_referred": 1, "total_points_earned": REFERRAL_REWARD_POINTS}}
    )

    # Award bonus points to referee
    try:
        from routes.points import award_points
        await award_points(db, ref["user_id"], REFERRAL_REWARD_POINTS, "referral", "Referred a new user!")
        await award_points(db, uid, REFEREE_BONUS_POINTS, "referral_bonus", "Welcome bonus from referral!")
    except Exception:
        pass

    return {"status": "redeemed", "referrer_points": REFERRAL_REWARD_POINTS, "your_bonus": REFEREE_BONUS_POINTS}


@router.get("/stats")
async def get_referral_stats(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    ref = await db.referrals.find_one({"user_id": user["user_id"]}, {"_id": 0})
    if not ref:
        return {"total_referred": 0, "total_points_earned": 0, "referred_users": []}
    ref.pop("referred_users", None)
    return ref
