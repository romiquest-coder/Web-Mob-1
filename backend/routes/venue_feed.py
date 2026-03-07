"""
Unified Venue Feed — combines business content, premium member posts,
and regular food posts into a single X-style timeline.
"""
from fastapi import APIRouter, Request, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, List
import uuid
import os
import re
import logging
from datetime import datetime, timezone, timedelta
from routes.auth import get_user_from_request

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/venues")


# ── Models ──────────────────────────────────────────────────────────────────

class PersonalSubscriptionCheckout(BaseModel):
    origin_url: str
    tier: str = "basic"  # "basic" ($10) or "pro" ($20)


# ── Helpers ──────────────────────────────────────────────────────────────────

PERSONAL_TIERS = {
    "basic": {"price": 10.00, "label": "Basic", "features": ["Post FoodCards", "Basic visibility", "Premium badge"]},
    "pro":   {"price": 20.00, "label": "Pro",   "features": ["Priority feed placement", "Analytics", "Unlimited posts", "Premium offer highlights"]},
}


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


async def get_premium_status(db, user_id: str) -> dict:
    """Check if user has an active personal premium subscription."""
    sub = await db.personal_subscriptions.find_one({"user_id": user_id}, {"_id": 0})
    if not sub:
        return {"is_premium": False, "tier": None}
    expires = sub.get("expires_at")
    if expires:
        try:
            exp_dt = datetime.fromisoformat(expires)
            if exp_dt.tzinfo is None:
                exp_dt = exp_dt.replace(tzinfo=timezone.utc)
            if exp_dt < datetime.now(timezone.utc):
                return {"is_premium": False, "tier": sub.get("tier"), "expired": True}
        except Exception:
            pass
    if sub.get("status") == "active":
        return {"is_premium": True, "tier": sub.get("tier"), "expires_at": expires}
    return {"is_premium": False, "tier": sub.get("tier")}


# ── Feed Endpoint ────────────────────────────────────────────────────────────

@router.get("/feed")
async def get_venue_feed(
    request: Request,
    tab: str = "for_you",
    city: str = "",
    page: int = 1,
    limit: int = 20,
):
    """
    Unified venue feed combining posts, business content, and FoodCards.
    Tabs: for_you, following, trending, deals, home_cooked
    """
    db = request.app.state.db
    user_id = await _get_user_id(request)
    skip = (page - 1) * limit
    items = []

    if tab == "deals":
        # Only business deals
        query = {"active": True, "type": "deal"}
        if city:
            query["city"] = {"$regex": re.escape(city.split(",")[0].strip()), "$options": "i"}
        docs = await db.business_content.find(query, {"_id": 0}).sort(
            [("is_featured", -1), ("created_at", -1)]
        ).skip(skip).limit(limit).to_list(limit)
        for d in docs:
            d["feed_type"] = "deal"
        items = docs

    elif tab == "home_cooked":
        # Posts tagged as home-cooked
        query = {"privacy": "public"}
        query["$or"] = [
            {"tags": {"$in": ["homecooked", "homecooking", "homemade", "HomeCooked"]}},
            {"is_home_cooked": True},
            {"vibe": {"$regex": "home", "$options": "i"}},
        ]
        if city:
            query["city"] = {"$regex": re.escape(city.split(",")[0].strip()), "$options": "i"}
        docs = await db.posts.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
        for d in docs:
            d["feed_type"] = "post"
        items = docs

    elif tab == "following":
        if not user_id:
            return {"items": [], "page": page, "has_more": False}
        follows = await db.social_follows.find(
            {"follower_id": user_id}, {"_id": 0, "following_id": 1}
        ).to_list(500)
        following_ids = [f["following_id"] for f in follows]
        if not following_ids:
            return {"items": [], "page": page, "has_more": False}
        query = {"user_id": {"$in": following_ids}, "privacy": "public"}
        docs = await db.posts.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
        for d in docs:
            d["feed_type"] = "post"
        items = docs

    elif tab == "trending":
        # Posts with most engagement in last 7 days
        week_ago = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()
        pipeline = [
            {"$match": {"privacy": "public", "created_at": {"$gte": week_ago}}},
            {"$addFields": {
                "engagement": {
                    "$add": [
                        {"$size": {"$ifNull": ["$likes", []]}},
                        {"$ifNull": ["$comments_count", 0]},
                        {"$ifNull": ["$shares", 0]},
                    ]
                }
            }},
            {"$sort": {"engagement": -1}},
            {"$skip": skip},
            {"$limit": limit},
            {"$project": {"_id": 0}},
        ]
        docs = await db.posts.aggregate(pipeline).to_list(limit)
        for d in docs:
            d["feed_type"] = "post"
        items = docs

    else:
        # for_you — merge posts + business content, premium first
        post_query = {"privacy": "public"}
        if city:
            post_query["city"] = {"$regex": re.escape(city.split(",")[0].strip()), "$options": "i"}

        posts = await db.posts.find(post_query, {"_id": 0}).sort(
            [("is_promoted", -1), ("created_at", -1)]
        ).skip(skip).limit(limit).to_list(limit)
        for p in posts:
            p["feed_type"] = "post"

        biz_query = {"active": True}
        if city:
            biz_query["city"] = {"$regex": re.escape(city.split(",")[0].strip()), "$options": "i"}
        biz_content = await db.business_content.find(biz_query, {"_id": 0}).sort(
            [("is_featured", -1), ("created_at", -1)]
        ).limit(5).to_list(5)
        for b in biz_content:
            b["feed_type"] = b.get("type", "venue_post")

        # Interleave: promoted/featured first, then by date
        combined = posts + biz_content
        combined.sort(key=lambda x: (
            -(1 if x.get("is_promoted") or x.get("is_featured") else 0),
            x.get("created_at", "")
        ), reverse=False)
        combined.sort(key=lambda x: x.get("created_at", ""), reverse=True)
        # Push promoted to top
        promoted = [x for x in combined if x.get("is_promoted") or x.get("is_featured")]
        rest = [x for x in combined if not (x.get("is_promoted") or x.get("is_featured"))]
        items = promoted + rest

    # Enrich with user premium status
    for item in items:
        uid = item.get("user_id")
        if uid:
            premium = await get_premium_status(db, uid)
            item["is_premium_member"] = premium.get("is_premium", False)
            item["premium_tier"] = premium.get("tier")
            # Check business status too
            biz = await db.business_profiles.find_one(
                {"user_id": uid, "status": "active"}, {"_id": 0, "name": 1, "is_featured": 1}
            )
            if biz:
                item["is_verified_business"] = True
                item["business_name"] = biz.get("name", "")

    has_more = len(items) >= limit
    return {"items": items, "page": page, "has_more": has_more, "tab": tab}


# ── Trending Hashtags ────────────────────────────────────────────────────────

@router.get("/trending-tags")
async def get_trending_tags(request: Request, limit: int = 10):
    db = request.app.state.db
    week_ago = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()
    pipeline = [
        {"$match": {"created_at": {"$gte": week_ago}, "tags": {"$exists": True, "$ne": []}}},
        {"$unwind": "$tags"},
        {"$group": {"_id": "$tags", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": limit},
    ]
    tags = await db.posts.aggregate(pipeline).to_list(limit)
    return {"tags": [{"tag": t["_id"], "count": t["count"]} for t in tags]}


# ── Top Premium Members ──────────────────────────────────────────────────────

@router.get("/top-members")
async def get_top_members(request: Request, limit: int = 8):
    db = request.app.state.db
    # Active premium subscribers with most posts
    pipeline = [
        {"$match": {"status": "active"}},
        {"$sort": {"created_at": -1}},
        {"$limit": limit * 2},
    ]
    subs = await db.personal_subscriptions.aggregate(pipeline).to_list(limit * 2)
    members = []
    for s in subs:
        uid = s.get("user_id")
        user = await db.users.find_one({"user_id": uid}, {"_id": 0, "user_id": 1, "name": 1, "picture": 1, "username": 1})
        if user:
            post_count = await db.posts.count_documents({"user_id": uid})
            members.append({**user, "tier": s.get("tier"), "post_count": post_count})
        if len(members) >= limit:
            break
    # Also add active businesses
    biz_list = await db.business_profiles.find(
        {"status": "active", "subscription.status": "active"}, {"_id": 0, "business_id": 1, "name": 1, "cover_image": 1, "cuisine": 1}
    ).limit(4).to_list(4)
    for b in biz_list:
        members.append({
            "user_id": b.get("business_id"),
            "name": b.get("name"),
            "picture": b.get("cover_image"),
            "tier": "business",
            "is_business": True,
        })
    return {"members": members[:limit]}


# ── Personal Premium Subscription ────────────────────────────────────────────

@router.get("/subscription/status")
async def get_subscription_status(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db

    personal = await get_premium_status(db, user["user_id"])
    biz = await db.business_profiles.find_one({"user_id": user["user_id"]}, {"_id": 0})
    is_biz_active = False
    if biz:
        sub = biz.get("subscription", {})
        is_biz_active = sub.get("status") == "active"

    return {
        "personal": personal,
        "business": {"is_active": is_biz_active, "name": biz.get("name") if biz else None},
        "can_post": personal.get("is_premium", False) or is_biz_active,
        "tiers": PERSONAL_TIERS,
    }


@router.post("/subscription/checkout")
async def create_personal_subscription(req: PersonalSubscriptionCheckout, request: Request):
    """Create Stripe checkout for personal premium subscription."""
    user = await get_user_from_request(request)
    db = request.app.state.db

    tier_info = PERSONAL_TIERS.get(req.tier)
    if not tier_info:
        raise HTTPException(status_code=400, detail="Invalid tier. Use 'basic' or 'pro'")

    from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest
    api_key = os.environ.get("STRIPE_API_KEY", "")
    stripe = StripeCheckout(api_key=api_key, webhook_url="")

    origin = req.origin_url.rstrip("/")
    success_url = f"{origin}/venues?subscription=success&session_id={{CHECKOUT_SESSION_ID}}&tier={req.tier}"
    cancel_url = f"{origin}/venues"

    checkout_req = CheckoutSessionRequest(
        amount=tier_info["price"],
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "user_id": user["user_id"],
            "type": "personal_premium",
            "tier": req.tier,
        },
    )
    session = await stripe.create_checkout_session(checkout_req)

    txn = {
        "transaction_id": f"txn_{uuid.uuid4().hex[:12]}",
        "user_id": user["user_id"],
        "amount": tier_info["price"],
        "tier": req.tier,
        "currency": "usd",
        "stripe_session_id": session.session_id,
        "payment_status": "pending",
        "status": "initiated",
        "metadata": {"type": "personal_premium"},
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.payment_transactions.insert_one(txn)
    return {"url": session.url, "session_id": session.session_id}


@router.get("/subscription/verify/{session_id}")
async def verify_subscription(session_id: str, request: Request):
    """Poll Stripe and activate personal premium on success."""
    user = await get_user_from_request(request)
    db = request.app.state.db

    txn = await db.payment_transactions.find_one(
        {"stripe_session_id": session_id, "user_id": user["user_id"]}, {"_id": 0}
    )
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")

    if txn.get("status") == "completed":
        return {"payment_status": "paid", "status": "completed", "already_processed": True}

    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    api_key = os.environ.get("STRIPE_API_KEY", "")
    stripe = StripeCheckout(api_key=api_key, webhook_url="")
    checkout_status = await stripe.get_checkout_status(session_id)

    await db.payment_transactions.update_one(
        {"stripe_session_id": session_id},
        {"$set": {
            "payment_status": checkout_status.payment_status,
            "status": "completed" if checkout_status.payment_status == "paid" else txn["status"],
        }}
    )

    if checkout_status.payment_status == "paid" and txn.get("status") != "completed":
        expires_at = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
        await db.personal_subscriptions.update_one(
            {"user_id": user["user_id"]},
            {"$set": {
                "user_id": user["user_id"],
                "status": "active",
                "tier": txn.get("tier", "basic"),
                "stripe_session_id": session_id,
                "activated_at": datetime.now(timezone.utc).isoformat(),
                "expires_at": expires_at,
            }},
            upsert=True,
        )

    return {
        "payment_status": checkout_status.payment_status,
        "status": "completed" if checkout_status.payment_status == "paid" else txn["status"],
    }



@router.post("/subscription/webhook")
async def stripe_webhook(request: Request):
    """Stripe webhook for reliable payment confirmation (backup to polling)."""
    db = request.app.state.db
    try:
        body = await request.json()
        event_type = body.get("type", "")
        data = body.get("data", {}).get("object", {})

        if event_type == "checkout.session.completed":
            session_id = data.get("id", "")
            payment_status = data.get("payment_status", "")
            metadata = data.get("metadata", {})
            user_id = metadata.get("user_id")

            if payment_status == "paid" and user_id:
                # Update transaction
                await db.payment_transactions.update_one(
                    {"stripe_session_id": session_id},
                    {"$set": {"payment_status": "paid", "status": "completed"}}
                )
                # Activate subscription
                expires_at = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
                await db.personal_subscriptions.update_one(
                    {"user_id": user_id},
                    {"$set": {
                        "user_id": user_id,
                        "status": "active",
                        "tier": metadata.get("tier", "basic"),
                        "stripe_session_id": session_id,
                        "activated_at": datetime.now(timezone.utc).isoformat(),
                        "expires_at": expires_at,
                    }},
                    upsert=True,
                )
                return {"status": "ok", "action": "subscription_activated"}

        return {"status": "ok", "action": "ignored"}
    except Exception as e:
        return {"status": "error", "detail": str(e)}
