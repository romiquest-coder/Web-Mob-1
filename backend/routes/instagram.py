"""
Instagram Graph API integration.
Requires INSTAGRAM_APP_ID and INSTAGRAM_APP_SECRET from Meta Developer portal.
NOTE: Instagram Basic Display API was deprecated Dec 2024.
      This uses the Graph API — requires Business/Creator Instagram accounts.
"""
from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional
import os
import httpx
import logging
from datetime import datetime, timezone, timedelta
from routes.auth import get_user_from_request

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/instagram")

APP_ID     = os.environ.get("INSTAGRAM_APP_ID", "")
APP_SECRET = os.environ.get("INSTAGRAM_APP_SECRET", "")
BACKEND_URL = os.environ.get("BACKEND_PUBLIC_URL", "")


@router.get("/auth-url")
async def get_auth_url(request: Request):
    """Returns the Instagram OAuth URL for the frontend to redirect to."""
    if not APP_ID:
        raise HTTPException(status_code=503, detail="Instagram App ID not configured. Add INSTAGRAM_APP_ID to .env")
    redirect_uri = f"{BACKEND_URL}/api/instagram/callback"
    scope = "instagram_basic,instagram_content_publish,pages_show_list"
    url = (
        f"https://www.facebook.com/v19.0/dialog/oauth"
        f"?client_id={APP_ID}"
        f"&redirect_uri={redirect_uri}"
        f"&scope={scope}"
        f"&response_type=code"
    )
    return {"url": url}


@router.get("/callback")
async def instagram_callback(code: str, request: Request):
    """Exchange auth code for long-lived token. Redirects to /profile after success."""
    redirect_uri = f"{BACKEND_URL}/api/instagram/callback"

    async with httpx.AsyncClient() as client:
        # Exchange code for short-lived token
        res = await client.get(
            "https://graph.facebook.com/v19.0/oauth/access_token",
            params={"client_id": APP_ID, "client_secret": APP_SECRET, "redirect_uri": redirect_uri, "code": code},
        )
    if not res.is_success:
        raise HTTPException(status_code=400, detail="Instagram token exchange failed")

    data = res.json()
    short_token = data.get("access_token")

    # Exchange for long-lived token (60-day expiry)
    async with httpx.AsyncClient() as client:
        ll_res = await client.get(
            "https://graph.facebook.com/v19.0/oauth/access_token",
            params={"grant_type": "fb_exchange_token", "client_id": APP_ID, "client_secret": APP_SECRET, "fb_exchange_token": short_token},
        )
    ll_data = ll_res.json() if ll_res.is_success else data
    long_token = ll_data.get("access_token", short_token)
    expires_in = ll_data.get("expires_in", 5184000)

    # Get IG user info
    async with httpx.AsyncClient() as client:
        me_res = await client.get("https://graph.facebook.com/v19.0/me", params={"fields": "id,name,instagram_business_account", "access_token": long_token})
    me = me_res.json() if me_res.is_success else {}
    ig_account = me.get("instagram_business_account", {})

    # Try to get current FoodQuest user from cookie
    user_id = None
    try:
        user = await get_user_from_request(request)
        user_id = user["user_id"]
    except Exception:
        pass

    # Store token
    db = request.app.state.db
    await db.instagram_tokens.update_one(
        {"user_id": user_id} if user_id else {"ig_user_id": ig_account.get("id")},
        {"$set": {
            "user_id": user_id,
            "ig_user_id": ig_account.get("id"),
            "ig_name": me.get("name"),
            "access_token": long_token,
            "expires_at": (datetime.now(timezone.utc) + timedelta(seconds=expires_in)).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }},
        upsert=True,
    )

    # Redirect frontend to profile with success flag
    from fastapi.responses import RedirectResponse
    return RedirectResponse(url=f"{BACKEND_URL.replace('/api', '')}#instagram_connected=1")


@router.get("/posts")
async def get_instagram_posts(request: Request, limit: int = 12):
    """Fetch authenticated user's Instagram posts."""
    user = await get_user_from_request(request)
    db = request.app.state.db

    token_doc = await db.instagram_tokens.find_one({"user_id": user["user_id"]}, {"_id": 0})
    if not token_doc:
        raise HTTPException(status_code=404, detail="Instagram not connected")

    ig_user_id = token_doc.get("ig_user_id")
    access_token = token_doc.get("access_token")
    if not ig_user_id:
        raise HTTPException(status_code=400, detail="No Instagram account linked")

    async with httpx.AsyncClient() as client:
        res = await client.get(
            f"https://graph.facebook.com/v19.0/{ig_user_id}/media",
            params={"fields": "id,caption,media_type,media_url,thumbnail_url,timestamp,like_count,comments_count", "access_token": access_token, "limit": limit},
        )
    if not res.is_success:
        raise HTTPException(status_code=400, detail="Failed to fetch Instagram posts")

    raw = res.json().get("data", [])
    posts = [
        {
            "id": p.get("id"),
            "caption": p.get("caption", "")[:280],
            "image": p.get("media_url") or p.get("thumbnail_url", ""),
            "media_type": p.get("media_type"),
            "timestamp": p.get("timestamp"),
            "likes": p.get("like_count", 0),
            "comments": p.get("comments_count", 0),
            "source": "instagram",
        }
        for p in raw if p.get("media_type") in ("IMAGE", "CAROUSEL_ALBUM")
    ]
    return {"posts": posts, "connected": True, "ig_name": token_doc.get("ig_name")}


@router.get("/status")
async def get_instagram_status(request: Request):
    """Check if the user has Instagram connected."""
    try:
        user = await get_user_from_request(request)
    except Exception:
        return {"connected": False}
    db = request.app.state.db
    token = await db.instagram_tokens.find_one({"user_id": user["user_id"]}, {"_id": 0, "ig_name": 1, "ig_user_id": 1})
    if token:
        return {"connected": True, "ig_name": token.get("ig_name"), "ig_user_id": token.get("ig_user_id")}
    return {"connected": False}


@router.delete("/disconnect")
async def disconnect_instagram(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    await db.instagram_tokens.delete_one({"user_id": user["user_id"]})
    return {"disconnected": True}
