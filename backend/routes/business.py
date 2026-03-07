from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, List
import uuid
import os
import re
import logging
from datetime import datetime, timezone, timedelta
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout,
    CheckoutSessionRequest,
)
from routes.auth import get_user_from_request

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/business")

# Fixed price — never accept from frontend
MEMBERSHIP_PRICE_USD = 10.00
FEATURED_PRICE_USD = 25.00
MEMBERSHIP_DURATION_DAYS = 30


# ── Models ──────────────────────────────────────────────────────────────────

class BusinessProfileIn(BaseModel):
    name: str
    tagline: Optional[str] = ""
    description: Optional[str] = ""
    cuisine: Optional[str] = ""
    category: Optional[str] = "Restaurant"
    address: Optional[str] = ""
    city: Optional[str] = ""
    suburb: Optional[str] = ""
    country: Optional[str] = ""
    phone: Optional[str] = ""
    website: Optional[str] = ""
    email: Optional[str] = ""
    cover_image: Optional[str] = ""
    images: Optional[List[str]] = []
    tags: Optional[List[str]] = []
    price_range: Optional[str] = "$$"
    hours: Optional[str] = ""


class CheckoutRequest(BaseModel):
    origin_url: str
    tier: Optional[str] = "standard"  # "standard" ($10) or "featured" ($25)


# ── Helpers ──────────────────────────────────────────────────────────────────

def _stripe():
    api_key = os.environ.get("STRIPE_API_KEY", "")
    return StripeCheckout(api_key=api_key, webhook_url="")


async def _get_business(db, user_id: str) -> Optional[dict]:
    return await db.business_profiles.find_one({"user_id": user_id}, {"_id": 0})


def _is_active(business: dict) -> bool:
    sub = business.get("subscription", {})
    if sub.get("status") != "active":
        return False
    expires = sub.get("expires_at")
    if not expires:
        return True
    try:
        exp_dt = datetime.fromisoformat(expires)
        if exp_dt.tzinfo is None:
            exp_dt = exp_dt.replace(tzinfo=timezone.utc)
        return exp_dt > datetime.now(timezone.utc)
    except Exception:
        return False


# ── Endpoints ────────────────────────────────────────────────────────────────

@router.post("/register")
async def register_business(data: BusinessProfileIn, request: Request):
    """Create or update the business profile for the authenticated user."""
    user = await get_user_from_request(request)
    db = request.app.state.db

    existing = await _get_business(db, user["user_id"])
    if existing:
        # Update profile fields only
        updates = {k: v for k, v in data.model_dump().items() if v is not None}
        await db.business_profiles.update_one(
            {"user_id": user["user_id"]}, {"$set": updates}
        )
        updated = await _get_business(db, user["user_id"])
        return updated

    business_id = f"biz_{uuid.uuid4().hex[:12]}"
    doc = {
        "business_id": business_id,
        "user_id": user["user_id"],
        "owner_name": user.get("name", ""),
        "owner_email": user.get("email", ""),
        **data.model_dump(),
        "status": "pending",
        "subscription": {"status": "inactive"},
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.business_profiles.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id"}


@router.get("/me")
async def get_my_business(request: Request):
    """Get the authenticated user's business profile."""
    user = await get_user_from_request(request)
    db = request.app.state.db
    biz = await _get_business(db, user["user_id"])
    if not biz:
        raise HTTPException(status_code=404, detail="No business profile found")
    biz["is_active"] = _is_active(biz)
    return biz


@router.post("/checkout")
async def create_checkout(req: CheckoutRequest, request: Request):
    """Create a $10/month Stripe checkout session for the business membership."""
    user = await get_user_from_request(request)
    db = request.app.state.db

    # Ensure business profile exists
    biz = await _get_business(db, user["user_id"])
    if not biz:
        raise HTTPException(status_code=400, detail="Create a business profile first")

    price = FEATURED_PRICE_USD if req.tier == "featured" else MEMBERSHIP_PRICE_USD
    origin = req.origin_url.rstrip("/")
    success_url = f"{origin}/business?session_id={{CHECKOUT_SESSION_ID}}&tier={req.tier}"
    cancel_url = f"{origin}/business/register"

    stripe = _stripe()
    checkout_req = CheckoutSessionRequest(
        amount=price,
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "user_id": user["user_id"],
            "business_id": biz["business_id"],
            "type": "business_membership",
        },
    )
    session = await stripe.create_checkout_session(checkout_req)

    # Record pending transaction
    txn = {
        "transaction_id": f"txn_{uuid.uuid4().hex[:12]}",
        "user_id": user["user_id"],
        "business_id": biz["business_id"],
        "amount": price,
        "tier": req.tier,
        "currency": "usd",
        "stripe_session_id": session.session_id,
        "payment_status": "pending",
        "status": "initiated",
        "metadata": {"type": "business_membership"},
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.payment_transactions.insert_one(txn)

    return {"url": session.url, "session_id": session.session_id}


@router.get("/payment/status/{session_id}")
async def get_payment_status(session_id: str, request: Request):
    """Poll Stripe for payment status and activate subscription on success."""
    user = await get_user_from_request(request)
    db = request.app.state.db

    # Check if already processed (idempotency)
    txn = await db.payment_transactions.find_one(
        {"stripe_session_id": session_id, "user_id": user["user_id"]}, {"_id": 0}
    )
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")

    if txn.get("status") == "completed":
        return {"payment_status": "paid", "status": "completed", "already_processed": True}

    stripe = _stripe()
    checkout_status = await stripe.get_checkout_status(session_id)

    update: dict = {
        "payment_status": checkout_status.payment_status,
        "status": "completed" if checkout_status.payment_status == "paid" else txn["status"],
    }
    await db.payment_transactions.update_one(
        {"stripe_session_id": session_id}, {"$set": update}
    )

    # Activate subscription on successful payment (once only)
    if checkout_status.payment_status == "paid" and txn.get("status") != "completed":
        # For renewals: extend from current expiry if still active, else from now
        biz = await _get_business(db, user["user_id"])
        current_sub = biz.get("subscription", {}) if biz else {}
        base_dt = datetime.now(timezone.utc)
        if current_sub.get("status") == "active" and current_sub.get("expires_at"):
            try:
                exp = datetime.fromisoformat(current_sub["expires_at"])
                if exp.tzinfo is None:
                    exp = exp.replace(tzinfo=timezone.utc)
                if exp > base_dt:
                    base_dt = exp  # extend from current expiry
            except Exception:
                pass

        expires_at = (base_dt + timedelta(days=MEMBERSHIP_DURATION_DAYS)).isoformat()
        is_featured = txn.get("tier") == "featured"
        await db.business_profiles.update_one(
            {"user_id": user["user_id"]},
            {
                "$set": {
                    "status": "active",
                    "is_featured": is_featured,
                    "subscription": {
                        "status": "active",
                        "tier": txn.get("tier", "standard"),
                        "stripe_session_id": session_id,
                        "activated_at": datetime.now(timezone.utc).isoformat(),
                        "expires_at": expires_at,
                    },
                }
            },
        )

    return {
        "payment_status": checkout_status.payment_status,
        "status": update["status"],
        "amount_total": checkout_status.amount_total,
    }


@router.get("/listings")
async def get_business_listings(
    request: Request,
    city: str = "",
    cuisine: str = "",
    category: str = "",
    limit: int = 20,
    skip: int = 0,
):
    """Public endpoint — returns all active/paid business listings."""
    db = request.app.state.db
    query: dict = {"status": "active", "subscription.status": "active"}
    if city:
        query["city"] = {"$regex": re.escape(city), "$options": "i"}
    if cuisine:
        query["cuisine"] = {"$regex": re.escape(cuisine), "$options": "i"}
    if category:
        query["category"] = {"$regex": re.escape(category), "$options": "i"}

    listings = await db.business_profiles.find(query, {"_id": 0, "user_id": 0}).sort(
        [("is_featured", -1), ("created_at", -1)]  # featured first, then newest
    ).skip(skip).limit(limit).to_list(limit)

    # Add is_active flag
    for biz in listings:
        biz["is_active"] = _is_active(biz)

    total = await db.business_profiles.count_documents(query)
    return {"listings": listings, "total": total}


@router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    """Stripe webhook handler."""
    body = await request.body()
    sig = request.headers.get("Stripe-Signature", "")
    try:
        stripe = _stripe()
        event = await stripe.handle_webhook(body, sig)
        db = request.app.state.db
        if event.payment_status == "paid":
            await db.payment_transactions.update_one(
                {"stripe_session_id": event.session_id},
                {"$set": {"payment_status": "paid", "status": "completed"}},
            )
    except Exception as e:
        logger.warning(f"Webhook error: {e}")
    return {"received": True}
