from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional
import json
import os
import logging
from datetime import datetime, timezone
from routes.auth import get_user_from_request

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/push")

VAPID_PUBLIC  = os.environ.get("VAPID_PUBLIC_KEY", "")
VAPID_PRIVATE = os.environ.get("VAPID_PRIVATE_KEY", "")
VAPID_EMAIL   = os.environ.get("VAPID_EMAIL", "mailto:hello@foodquest.app")


class PushSubscriptionIn(BaseModel):
    endpoint: str
    keys: dict      # { p256dh, auth }
    city: Optional[str] = ""


@router.post("/subscribe")
async def subscribe(data: PushSubscriptionIn, request: Request):
    """Save a push subscription for the current user (or anonymous)."""
    db = request.app.state.db

    user_id = None
    try:
        user = await get_user_from_request(request)
        user_id = user["user_id"]
    except Exception:
        pass  # anonymous subscription allowed

    # Upsert by endpoint (idempotent)
    await db.push_subscriptions.update_one(
        {"endpoint": data.endpoint},
        {"$set": {
            "endpoint":  data.endpoint,
            "keys":      data.keys,
            "city":      data.city or "",
            "user_id":   user_id,
            "active":    True,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }},
        upsert=True,
    )
    return {"subscribed": True}


@router.delete("/unsubscribe")
async def unsubscribe(request: Request, endpoint: str):
    db = request.app.state.db
    await db.push_subscriptions.update_one({"endpoint": endpoint}, {"$set": {"active": False}})
    return {"unsubscribed": True}


@router.get("/vapid-key")
async def get_vapid_public_key():
    """Frontend needs the public key to subscribe."""
    return {"public_key": VAPID_PUBLIC}


async def send_push_to_city(db, city: str, title: str, body: str, url: str = "/venues"):
    """Send push notification to all active subscribers in a city. Call from other routes."""
    if not VAPID_PUBLIC or not VAPID_PRIVATE:
        logger.warning("VAPID keys not configured — skipping push")
        return 0

    try:
        from pywebpush import webpush, WebPushException
    except ImportError:
        logger.warning("pywebpush not installed")
        return 0

    subs = await db.push_subscriptions.find(
        {"active": True, "city": {"$regex": city[:20], "$options": "i"}}, {"_id": 0}
    ).to_list(500)

    sent = 0
    for sub in subs:
        try:
            webpush(
                subscription_info={"endpoint": sub["endpoint"], "keys": sub["keys"]},
                data=json.dumps({"title": title, "body": body, "url": url}),
                vapid_private_key=VAPID_PRIVATE,
                vapid_claims={"sub": VAPID_EMAIL},
            )
            sent += 1
        except Exception as e:
            if "410" in str(e) or "404" in str(e):
                await db.push_subscriptions.update_one({"endpoint": sub["endpoint"]}, {"$set": {"active": False}})
            else:
                logger.warning(f"Push failed: {e}")
    return sent


@router.post("/test")
async def test_push(request: Request, city: str = "London"):
    """Dev endpoint — send a test push to all city subscribers."""
    db = request.app.state.db
    sent = await send_push_to_city(db, city, "🍽️ New Deal in " + city, "A new restaurant deal just dropped — check it out!", "/venues")
    return {"sent": sent}
