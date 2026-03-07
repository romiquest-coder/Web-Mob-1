from fastapi import APIRouter, Request, UploadFile, File, Form, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, List
import uuid
import os
import logging
from datetime import datetime, timezone, timedelta
from pathlib import Path
from emergentintegrations.llm.chat import LlmChat, UserMessage
from cloud_storage import upload_image, delete_image, MAX_FILE_SIZE


# ── Helpers ──────────────────────────────────────────────────────────────────


logger = logging.getLogger(__name__)
router = APIRouter(prefix="/posts")
MAX_IMAGES = 10
FALLBACK_IMAGE = "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=75"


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


async def _get_user(request: Request):
    from routes.auth import get_user_from_request
    return await get_user_from_request(request)


async def _save_image(image: UploadFile, prefix: str = "") -> dict:
    """Save upload using Cloudinary (or local fallback). Handles images and videos."""
    content = await image.read()
    suffix = Path(image.filename or "upload").suffix.lower()
    from cloud_storage import VIDEO_EXTENSIONS, MAX_VIDEO_SIZE, MAX_FILE_SIZE
    is_video = suffix in VIDEO_EXTENSIONS
    max_sz = MAX_VIDEO_SIZE if is_video else MAX_FILE_SIZE
    if len(content) > max_sz:
        raise HTTPException(status_code=400, detail=f"File too large (max {'100' if is_video else '10'}MB): {image.filename}")
    return await upload_image(content, image.filename or "upload.jpg", folder="posts")


# ── AI Caption Generation ─────────────────────────────────────────────────────

class CaptionRequest(BaseModel):
    venue_name:   Optional[str] = ""
    location:     Optional[str] = ""
    cuisine:      Optional[str] = ""
    vibe:         Optional[str] = ""
    occasion:     Optional[str] = ""
    diet:         Optional[str] = ""
    notes:        Optional[str] = ""
    image_count:  Optional[int] = 1


@router.post("/generate-caption")
async def generate_caption(req: CaptionRequest, request: Request):
    """AI generates a caption + 3-5 hashtag tags for a post."""
    context_parts = []
    if req.venue_name: context_parts.append(f"venue: {req.venue_name}")
    if req.location:   context_parts.append(f"location: {req.location}")
    if req.cuisine:    context_parts.append(f"cuisine: {req.cuisine}")
    if req.vibe:       context_parts.append(f"vibe: {req.vibe}")
    if req.occasion:   context_parts.append(f"occasion: {req.occasion}")
    if req.diet:       context_parts.append(f"dietary: {req.diet}")
    if req.notes:      context_parts.append(f"notes: {req.notes}")

    context = " | ".join(context_parts) if context_parts else "a delicious food experience"

    api_key = os.environ.get("EMERGENT_LLM_KEY", "")
    session_id = str(uuid.uuid4())

    system_prompt = (
        "You are a social media copywriter for a food app. "
        "Return ONLY valid JSON, no markdown. "
        'Format: {"caption": string (1-2 engaging sentences with 1-2 food emoji), "tags": [string, string, ...3-5 hashtags without #]}'
    )
    prompt = (
        f"Write an engaging food post caption for: {context}.\n"
        "Caption should be personal, enthusiastic, and specific. "
        "Tags should be relevant food/location/occasion hashtags (no # symbol). "
        "Make it feel authentic, not corporate."
    )

    from routes.recommendations import clean_json_response
    import json
    chat = LlmChat(api_key=api_key, session_id=session_id, system_message=system_prompt).with_model("openai", "gpt-5.2")
    response = await chat.send_message(UserMessage(text=prompt))
    data = json.loads(clean_json_response(response))
    return data


# ── Create Post (multi-image) ─────────────────────────────────────────────────

@router.post("")
async def create_post(
    request: Request,
    caption:      str = Form(...),
    venue_name:   str = Form(default=""),
    location:     str = Form(default=""),
    city:         str = Form(default=""),
    cuisine:      str = Form(default=""),
    vibe:         str = Form(default=""),
    occasion:     str = Form(default=""),
    diet:         str = Form(default=""),
    notes:        str = Form(default=""),
    tags:         str = Form(default=""),      # comma-separated
    privacy:      str = Form(default="public"),
    images: List[UploadFile] = File(...),
):
    user = await _get_user(request)
    db   = request.app.state.db

    if not images or len(images) == 0:
        raise HTTPException(status_code=400, detail="At least one image required")
    if len(images) > MAX_IMAGES:
        raise HTTPException(status_code=400, detail=f"Max {MAX_IMAGES} images per post")

    # Save all images
    saved = []
    for img in images:
        if img.filename:
            saved.append(await _save_image(img, prefix=f"{user['user_id'][:8]}_"))

    if not saved:
        raise HTTPException(status_code=400, detail="No valid images uploaded")

    post_id = f"post_{uuid.uuid4().hex[:12]}"
    doc = {
        "post_id":      post_id,
        "user_id":      user["user_id"],
        "user_name":    user.get("name", "Foodie"),
        "user_avatar":  user.get("picture") or f"https://i.pravatar.cc/150?u={user['user_id']}",
        "user_handle":  user.get("username", "@foodie"),
        "caption":      caption.strip(),
        "venue_name":   venue_name.strip(),
        "location":     location.strip(),
        "city":         city.strip(),
        "cuisine":      cuisine.strip(),
        "vibe":         vibe.strip(),
        "occasion":     occasion.strip(),
        "diet":         diet.strip(),
        "notes":        notes.strip(),
        "tags":         [t.strip() for t in tags.split(",") if t.strip()],
        "privacy":      privacy if privacy in ("public","friends","family","private") else "public",
        "images":       saved,                         # list of {url, thumb_url, filename}
        "image_url":    saved[0]["url"],               # primary image (backward compat)
        "thumb_url":    saved[0].get("thumb_url", saved[0]["url"]),
        "image_count":  len(saved),
        "likes":        [],
        "saves":        [],
        "shares":       0,
        "comments_count": 0,
        "is_promoted":  False,
        "created_at":   datetime.now(timezone.utc).isoformat(),
    }
    await db.posts.insert_one(doc)

    # Award points for posting
    try:
        from routes.points import award_points
        await award_points(db, user["user_id"], 10, "post", "Created a food post")
    except Exception:
        pass

    return {k: v for k, v in doc.items() if k != "_id"}


# ── Promoted Post (business only) ─────────────────────────────────────────────

@router.post("/promote")
async def create_promoted_post(
    request: Request,
    caption:    str = Form(...),
    cta_label:  str = Form(default="Book Now"),   # Book / Order / View Menu
    cta_url:    str = Form(default=""),
    city:       str = Form(default=""),
    cuisine:    str = Form(default=""),
    tags:       str = Form(default=""),
    images: List[UploadFile] = File(...),
):
    """Create a sponsored/promoted post. Requires active business subscription."""
    user = await _get_user(request)
    db   = request.app.state.db

    biz = await db.business_profiles.find_one({"user_id": user["user_id"], "status": "active"}, {"_id": 0})
    if not biz:
        raise HTTPException(status_code=403, detail="Active business subscription required. Subscribe at /business")

    saved = []
    for img in images:
        if img.filename:
            saved.append(await _save_image(img, prefix=f"promo_{user['user_id'][:8]}_"))

    if not saved:
        raise HTTPException(status_code=400, detail="At least one image required")

    post_id = f"promo_{uuid.uuid4().hex[:12]}"
    doc = {
        "post_id":      post_id,
        "user_id":      user["user_id"],
        "user_name":    biz.get("name", "Business"),
        "user_avatar":  biz.get("cover_image") or f"https://i.pravatar.cc/150?u={user['user_id']}",
        "user_handle":  f"@{biz.get('name','').lower().replace(' ','')}",
        "caption":      caption.strip(),
        "venue_name":   biz.get("name", ""),
        "location":     biz.get("suburb", ""),
        "city":         city or biz.get("city", ""),
        "cuisine":      cuisine or biz.get("cuisine", ""),
        "tags":         [t.strip() for t in tags.split(",") if t.strip()],
        "privacy":      "public",
        "images":       saved,
        "image_url":    saved[0]["url"],
        "thumb_url":    saved[0].get("thumb_url", saved[0]["url"]),
        "image_count":  len(saved),
        "likes":        [],
        "saves":        [],
        "shares":       0,
        "comments_count": 0,
        "is_promoted":  True,
        "is_featured":  biz.get("is_featured", False),
        "cta_label":    cta_label,
        "cta_url":      cta_url,
        "business_id":  biz["business_id"],
        "promo_budget": biz.get("subscription", {}).get("tier", "standard"),
        "created_at":   datetime.now(timezone.utc).isoformat(),
        "expires_at":   (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
    }
    await db.posts.insert_one(doc)

    # Increment analytics
    await db.business_profiles.update_one({"user_id": user["user_id"]}, {"$inc": {"analytics.posts": 1}})

    return {k: v for k, v in doc.items() if k != "_id"}


# ── Highlight of the Day ─────────────────────────────────────────────────────

@router.get("/highlight-of-day")
async def get_highlight_of_day(request: Request, city: str = ""):
    """Return a single highlight image from recent posts (daily hero background)."""
    db = request.app.state.db
    api_base = os.environ.get("BACKEND_PUBLIC_URL", "")
    now = datetime.now(timezone.utc)
    day_ago = (now - timedelta(hours=24)).isoformat()
    week_ago = (now - timedelta(days=7)).isoformat()

    def build_query(from_ts: Optional[str]):
        query = {
            "privacy": "public",
            "image_url": {"$exists": True, "$ne": ""},
            "is_promoted": {"$ne": True},
        }
        if from_ts:
            query["created_at"] = {"$gte": from_ts}
        if city:
            import re as _re
            query["city"] = {"$regex": _re.escape(city.split(",")[0].strip()), "$options": "i"}
        return query

    posts = await db.posts.find(build_query(day_ago), {"_id": 0}).to_list(200)
    if not posts:
        posts = await db.posts.find(build_query(week_ago), {"_id": 0}).to_list(200)

    if not posts:
        return {
            "image_url": FALLBACK_IMAGE,
            "post_id": None,
            "caption": "",
            "user_name": "",
            "user_handle": "",
            "venue_name": "",
            "created_at": now.isoformat(),
            "score": 0,
        }

    def score(p: dict) -> float:
        likes = len(p.get("likes", []))
        saves = len(p.get("saves", []))
        shares = p.get("shares", 0) or 0
        comments = p.get("comments_count", 0) or 0
        return likes * 1.0 + saves * 1.5 + shares * 0.75 + comments * 0.5

    top = sorted(posts, key=score, reverse=True)[0]
    image_url = top.get("image_url")
    if not image_url and top.get("images"):
        image_url = top.get("images", [{}])[0].get("url")
    if not image_url:
        image_url = FALLBACK_IMAGE

    if image_url.startswith("/uploads"):
        image_url = f"{api_base}{image_url}"

    return {
        "image_url": image_url,
        "post_id": top.get("post_id"),
        "caption": top.get("caption", ""),
        "user_name": top.get("user_name", ""),
        "user_handle": top.get("user_handle", ""),
        "venue_name": top.get("venue_name", ""),
        "created_at": top.get("created_at", now.isoformat()),
        "score": score(top),
    }


# ── Trending Tags ─────────────────────────────────────────────────────────────

@router.get("/trending-tags")
async def get_trending_tags(request: Request, city: str = "", limit: int = 15):
    """Return most-used tags from posts in the last 7 days."""
    db = request.app.state.db
    now = datetime.now(timezone.utc)
    week_ago = (now - timedelta(days=7)).isoformat()

    match_stage = {"created_at": {"$gte": week_ago}, "tags": {"$exists": True, "$ne": []}}
    if city:
        import re as _re
        match_stage["city"] = {"$regex": _re.escape(city.split(",")[0].strip()), "$options": "i"}

    pipeline = [
        {"$match": match_stage},
        {"$unwind": "$tags"},
        {"$group": {"_id": {"$toLower": "$tags"}, "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": limit},
    ]
    results = await db.posts.aggregate(pipeline).to_list(limit)
    tags = [{"tag": r["_id"], "count": r["count"]} for r in results]
    return {"tags": tags}



# ── Feed (paginated + sponsored mixing + Following/For You tabs) ──────────────

@router.get("/feed")
async def get_feed(
    request: Request,
    city:   str = "",
    tag:    str = "",
    tab:    str = "for_you",  # "for_you" or "following"
    limit:  int = Query(default=12, le=30),
    cursor: Optional[str] = None,   # ISO timestamp for cursor-based pagination
):
    db = request.app.state.db
    api_base = os.environ.get("BACKEND_PUBLIC_URL", "")
    viewer_id = await _get_user_id(request)

    # City filter
    import re as _re
    city_filter = {}
    if city:
        city_filter = {"city": {"$regex": _re.escape(city.split(",")[0].strip()), "$options": "i"}}

    # Tag filter
    tag_filter = {}
    if tag:
        tag_filter = {"tags": {"$regex": _re.escape(tag.strip()), "$options": "i"}}

    # Build query based on tab
    if tab == "following" and viewer_id:
        # Following tab: Only show posts from people user follows
        follow_docs = await db.follows.find({"follower_id": viewer_id}, {"_id": 0, "following_id": 1}).to_list(500)
        following_ids = [d["following_id"] for d in follow_docs]
        
        if not following_ids:
            return {"posts": [], "next_cursor": None, "has_more": False, "tab": "following", "message": "Follow users to see their posts here"}
        
        base_query = {
            **city_filter, 
            **tag_filter, 
            "user_id": {"$in": following_ids},
            "is_promoted": {"$ne": True}
        }
    else:
        # For You tab: Algorithmic feed (public posts + friends/family for followed users)
        if viewer_id:
            follow_docs = await db.follows.find({"follower_id": viewer_id}, {"_id": 0, "following_id": 1}).to_list(500)
            following_ids = [d["following_id"] for d in follow_docs]
            privacy_filter = {"$or": [
                {"privacy": "public"},
                {"privacy": {"$in": ["friends","family"]}, "user_id": {"$in": following_ids}},
                {"user_id": viewer_id},
            ]}
        else:
            privacy_filter = {"privacy": "public"}
        
        base_query = {**city_filter, **tag_filter, **privacy_filter, "is_promoted": {"$ne": True}}

    # Cursor pagination
    if cursor:
        try:
            base_query["created_at"] = {"$lt": cursor}
        except Exception:
            pass

    posts = await db.posts.find(base_query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)

    # Mix in promoted posts (1 per page, after position 3) - only for "for_you" tab
    if tab == "for_you":
        promo_query = {**city_filter, "is_promoted": True, "expires_at": {"$gt": datetime.now(timezone.utc).isoformat()}}
        promos = await db.posts.find(promo_query, {"_id": 0}).sort([("is_featured", -1), ("created_at", -1)]).limit(2).to_list(2)

        # Inject sponsored posts at position 3 and 7
        final_posts = list(posts)
        for i, promo in enumerate(promos):
            pos = 3 + i * 4
            if pos <= len(final_posts):
                final_posts.insert(pos, promo)
    else:
        final_posts = list(posts)

    # Enrich posts with user info and badges
    user_ids = list(set(p.get("user_id") for p in final_posts if p.get("user_id")))
    users_info = await db.users.find(
        {"user_id": {"$in": user_ids}},
        {"_id": 0, "user_id": 1, "name": 1, "username": 1, "picture": 1, "verified_badge": 1}
    ).to_list(len(user_ids))
    users_map = {u["user_id"]: u for u in users_info}

    for p in final_posts:
        p["likes_count"]   = len(p.get("likes", []))
        p["saves_count"]   = len(p.get("saves", []))
        p["viewer_liked"]  = viewer_id in p.get("likes", []) if viewer_id else False
        p["viewer_saved"]  = viewer_id in p.get("saves", []) if viewer_id else False
        
        # Add user badge info
        user_info = users_map.get(p.get("user_id"), {})
        p["user_verified_badge"] = user_info.get("verified_badge")
        p["user_name"] = user_info.get("name", p.get("user_name", ""))
        p["user_picture"] = user_info.get("picture", p.get("user_picture"))
        
        if p.get("image_url", "").startswith("/uploads"):
            p["image_url"] = f"{api_base}{p['image_url']}"
        if p.get("thumb_url", "").startswith("/uploads"):
            p["thumb_url"] = f"{api_base}{p['thumb_url']}"
        for img in p.get("images", []):
            if img.get("url", "").startswith("/uploads"):
                img["url"] = f"{api_base}{img['url']}"

    next_cursor = posts[-1]["created_at"] if len(posts) == limit else None
    return {"posts": final_posts, "next_cursor": next_cursor, "has_more": bool(next_cursor), "tab": tab}


# ── Smart Recommendations ─────────────────────────────────────────────────────

@router.get("/recommendations")
async def get_recommendations(request: Request, city: str = "", tag: str = "", limit: int = 12):
    """Algorithm-driven post recommendations with reason labels."""
    db = request.app.state.db
    api_base = os.environ.get("BACKEND_PUBLIC_URL", "")
    viewer_id = await _get_user_id(request)
    now = datetime.now(timezone.utc)
    week_ago = (now - timedelta(days=7)).isoformat()

    import re as _re
    city_filter = {}
    if city:
        city_filter = {"city": {"$regex": _re.escape(city.split(",")[0].strip()), "$options": "i"}}

    tag_filter = {}
    if tag:
        tag_filter = {"tags": {"$regex": _re.escape(tag.strip()), "$options": "i"}}

    # Fetch candidates
    candidates = await db.posts.find(
        {**city_filter, **tag_filter, "privacy": "public", "created_at": {"$gte": week_ago}},
        {"_id": 0}
    ).sort("created_at", -1).limit(100).to_list(100)

    # User preferences
    user_cuisines: set = set()
    user_vibes: set = set()
    following_ids: set = set()

    if viewer_id:
        fl = await db.foodlist.find({"user_id": viewer_id}, {"_id": 0, "cuisine": 1, "vibe": 1}).to_list(100)
        user_cuisines = {i["cuisine"] for i in fl if i.get("cuisine")}
        user_vibes    = {i["vibe"]    for i in fl if i.get("vibe")}
        fol = await db.follows.find({"follower_id": viewer_id}, {"_id": 0, "following_id": 1}).to_list(500)
        following_ids = {d["following_id"] for d in fol}

    def score(p: dict) -> tuple:
        likes  = len(p.get("likes", []))
        saves  = len(p.get("saves", []))
        trend  = likes * 1.0 + saves * 1.5
        pref   = 2.0 if p.get("cuisine") in user_cuisines else 0.0
        pref  += 1.0 if p.get("vibe") in user_vibes else 0.0
        social = 2.0 if p.get("user_id") in following_ids else 0.0
        promo  = 0.3 if p.get("is_promoted") else 0.0
        return (trend + pref + social + promo, trend)

    def reason(p: dict) -> str:
        likes = len(p.get("likes", []))
        saves = len(p.get("saves", []))
        c = p.get("city") or city or "your city"
        cn = p.get("cuisine", "")
        if p.get("is_promoted"):      return "Promoted"
        if p.get("user_id") in following_ids: return "From someone you follow"
        if likes + saves > 50:        return f"Trending in {c.split(',')[0]}"
        if p.get("cuisine") in user_cuisines: return f"Matches your love of {cn}"
        return f"Popular in {c.split(',')[0]}"

    scored = sorted(candidates, key=score, reverse=True)[:limit]

    # Enrich
    for p in scored:
        p["likes_count"]    = len(p.get("likes", []))
        p["saves_count"]    = len(p.get("saves", []))
        p["viewer_liked"]   = viewer_id in p.get("likes", []) if viewer_id else False
        p["viewer_saved"]   = viewer_id in p.get("saves", []) if viewer_id else False
        p["reason"]         = reason(p)
        if p.get("image_url", "").startswith("/uploads"):
            p["image_url"] = f"{api_base}{p['image_url']}"
        if p.get("thumb_url", "").startswith("/uploads"):
            p["thumb_url"] = f"{api_base}{p['thumb_url']}"

    return {"posts": scored}


# ── Like / Save / Share ───────────────────────────────────────────────────────

@router.post("/{post_id}/like")
async def toggle_like(post_id: str, request: Request):
    user_id = await _get_user_id(request)
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    db = request.app.state.db
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0, "likes": 1})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    likes = post.get("likes", [])
    if user_id in likes:
        await db.posts.update_one({"post_id": post_id}, {"$pull": {"likes": user_id}})
        return {"liked": False, "count": len(likes) - 1}
    await db.posts.update_one({"post_id": post_id}, {"$push": {"likes": user_id}})
    # Notify post owner
    try:
        post_full = await db.posts.find_one({"post_id": post_id}, {"_id": 0, "user_id": 1, "caption": 1})
        if post_full and post_full.get("user_id") != user_id:
            from routes.notifications import create_notification
            viewer = await db.users.find_one({"user_id": user_id}, {"_id": 0, "name": 1})
            name = viewer.get("name", "Someone") if viewer else "Someone"
            await create_notification(db, post_full["user_id"], "like", name, f"{name} liked your post", "/foodie")
    except Exception:
        pass
    return {"liked": True, "count": len(likes) + 1}


@router.post("/{post_id}/save")
async def toggle_save(post_id: str, request: Request):
    user_id = await _get_user_id(request)
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    db = request.app.state.db
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0, "saves": 1})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    saves = post.get("saves", [])
    if user_id in saves:
        await db.posts.update_one({"post_id": post_id}, {"$pull": {"saves": user_id}})
        return {"saved": False, "count": len(saves) - 1}
    await db.posts.update_one({"post_id": post_id}, {"$push": {"saves": user_id}})
    return {"saved": True, "count": len(saves) + 1}


@router.post("/{post_id}/share")
async def share_post(post_id: str, request: Request):
    db = request.app.state.db
    await db.posts.update_one({"post_id": post_id}, {"$inc": {"shares": 1}})
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0, "image_url": 1, "caption": 1, "venue_name": 1})
    api_base = os.environ.get("BACKEND_PUBLIC_URL", "")
    share_url = f"{api_base}/foodie#{post_id}"
    return {"share_url": share_url, "copied": True}



class PostEditIn(BaseModel):
    caption:  Optional[str] = None
    tags:     Optional[str] = None    # comma-separated
    vibe:     Optional[str] = None
    occasion: Optional[str] = None
    notes:    Optional[str] = None


@router.put("/{post_id}")
async def edit_post(post_id: str, data: PostEditIn, request: Request):
    """Edit caption/tags of your own post."""
    user = await _get_user(request)
    db   = request.app.state.db
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0, "user_id": 1})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    if post["user_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Not your post")

    updates: dict = {"updated_at": datetime.now(timezone.utc).isoformat()}
    if data.caption is not None:  updates["caption"]  = data.caption.strip()
    if data.tags    is not None:  updates["tags"]     = [t.strip() for t in data.tags.split(",") if t.strip()]
    if data.vibe    is not None:  updates["vibe"]     = data.vibe
    if data.occasion is not None: updates["occasion"] = data.occasion
    if data.notes   is not None:  updates["notes"]    = data.notes

    await db.posts.update_one({"post_id": post_id}, {"$set": updates})
    updated = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    return updated


@router.delete("/{post_id}")
async def delete_post(post_id: str, request: Request):
    user = await _get_user(request)
    db   = request.app.state.db
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    if post["user_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Not your post")
    for img in post.get("images", [post]) if post.get("images") else [post]:
        pid   = img.get("public_id")
        store = img.get("storage", "cloudinary")
        if pid:
            await delete_image(pid, store)
    await db.posts.delete_one({"post_id": post_id})
    return {"deleted": True}


@router.get("/mine")
async def get_my_posts(request: Request):
    user = await _get_user(request)
    db   = request.app.state.db
    api_base = os.environ.get("BACKEND_PUBLIC_URL", "")
    posts = await db.posts.find({"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)
    for p in posts:
        p["likes_count"] = len(p.get("likes", []))
        p["saves_count"] = len(p.get("saves", []))
        if p.get("image_url", "").startswith("/uploads"):
            p["image_url"] = f"{api_base}{p['image_url']}"
    return {"posts": posts}


# ── Repost (FoodCard AI-templated reposting) ────────────────────────────────────

class RepostRequest(BaseModel):
    original_post_id: str
    comment: Optional[str] = ""  # User's comment on the repost
    use_ai_template: bool = True  # Generate AI caption


@router.post("/repost")
async def repost_foodcard(data: RepostRequest, request: Request):
    """Repost a FoodCard with AI-templated caption and attribution."""
    user = await _get_user(request)
    db = request.app.state.db
    
    # Get original post
    original = await db.posts.find_one({"post_id": data.original_post_id}, {"_id": 0})
    if not original:
        raise HTTPException(status_code=404, detail="Original post not found")
    
    # Get original author info
    original_author = await db.users.find_one(
        {"user_id": original.get("user_id")},
        {"_id": 0, "user_id": 1, "name": 1, "username": 1, "verified_badge": 1}
    )
    
    # Generate AI caption if requested
    ai_caption = ""
    if data.use_ai_template:
        try:
            api_key = os.environ.get("EMERGENT_LLM_KEY")
            if api_key:
                from emergentintegrations.llm.chat import LlmChat, UserMessage
                chat = LlmChat(
                    api_key=api_key, 
                    session_id=f"repost_{uuid.uuid4().hex[:8]}", 
                    system_message="Generate a short, engaging repost caption (max 100 chars). Be casual and food-focused."
                ).with_model("openai", "gpt-5.2")
                
                original_caption = original.get("caption", "")
                cuisine = original.get("cuisine", "")
                venue = original.get("venue_name", "")
                
                prompt = f"Create a repost caption for: '{original_caption}'. Cuisine: {cuisine}. Venue: {venue}. User comment: '{data.comment}'"
                ai_caption = await chat.send_message(UserMessage(text=prompt))
                ai_caption = ai_caption.strip().strip('"')
        except Exception as e:
            logger.warning(f"AI caption generation failed: {e}")
            ai_caption = ""
    
    # Create repost
    repost_id = f"post_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc).isoformat()
    
    repost = {
        "post_id": repost_id,
        "user_id": user["user_id"],
        "user_name": user.get("name", ""),
        "user_picture": user.get("picture"),
        "is_repost": True,
        "original_post_id": data.original_post_id,
        "original_author": {
            "user_id": original.get("user_id"),
            "name": original_author.get("name", "") if original_author else "",
            "username": original_author.get("username", "") if original_author else "",
            "verified_badge": original_author.get("verified_badge") if original_author else None,
        },
        "caption": ai_caption or data.comment or f"🔄 {original.get('caption', '')}",
        "repost_comment": data.comment,
        # Inherit original post data
        "image_url": original.get("image_url"),
        "thumb_url": original.get("thumb_url"),
        "images": original.get("images", []),
        "venue_name": original.get("venue_name"),
        "cuisine": original.get("cuisine"),
        "vibe": original.get("vibe"),
        "city": original.get("city"),
        "tags": original.get("tags", []),
        "privacy": "public",
        "likes": [],
        "saves": [],
        "created_at": now,
        "updated_at": now,
    }
    
    await db.posts.insert_one(repost)
    
    # Update original post repost count
    await db.posts.update_one(
        {"post_id": data.original_post_id},
        {"$inc": {"reposts_count": 1}}
    )
    
    # Notify original author
    try:
        from routes.notifications import create_notification
        await create_notification(
            db, 
            original.get("user_id"), 
            "repost", 
            user.get("name", "Someone"),
            f"{user.get('name', 'Someone')} reposted your FoodCard",
            f"/post/{repost_id}"
        )
    except Exception:
        pass
    
    return {
        "success": True,
        "post_id": repost_id,
        "repost": {k: v for k, v in repost.items() if k != "_id"},
        "message": "FoodCard reposted successfully"
    }


@router.get("/reposts/{post_id}")
async def get_reposts(post_id: str, request: Request):
    """Get all reposts of a post."""
    db = request.app.state.db
    
    reposts = await db.posts.find(
        {"original_post_id": post_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    
    return {"reposts": reposts, "count": len(reposts)}



# ══════════════════════════════════════════════════════════════════════════════
# WHAT'S COOKING - Trending Data Endpoint
# ══════════════════════════════════════════════════════════════════════════════

@router.get("/whats-cooking")
async def get_whats_cooking(request: Request):
    """
    Get trending data for "What's Cooking" sidebar:
    - Trending hashtags from recent posts
    - Popular cuisines
    - Hot venues (most posted about)
    - Active foodies (most posts this week)
    """
    db = request.app.state.db
    now = datetime.now(timezone.utc)
    week_ago = now - timedelta(days=7)
    day_ago = now - timedelta(days=1)
    
    try:
        # ── Trending Hashtags (from posts in last 7 days) ──
        hashtag_pipeline = [
            {"$match": {"created_at": {"$gte": week_ago}}},
            {"$unwind": "$tags"},
            {"$group": {"_id": "$tags", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}},
            {"$limit": 8}
        ]
        hashtags_cursor = db.posts.aggregate(hashtag_pipeline)
        trending_hashtags = []
        async for h in hashtags_cursor:
            if h["_id"]:
                trending_hashtags.append({
                    "tag": h["_id"],
                    "count": h["count"],
                    "trend": "up" if h["count"] > 5 else "stable"
                })
        
        # ── Popular Cuisines (from posts in last 7 days) ──
        cuisine_pipeline = [
            {"$match": {"created_at": {"$gte": week_ago}, "cuisine": {"$exists": True, "$ne": None}}},
            {"$group": {"_id": "$cuisine", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}},
            {"$limit": 5}
        ]
        cuisines_cursor = db.posts.aggregate(cuisine_pipeline)
        popular_cuisines = []
        async for c in cuisines_cursor:
            if c["_id"]:
                popular_cuisines.append({
                    "cuisine": c["_id"],
                    "count": c["count"]
                })
        
        # ── Hot Venues (most posted about this week) ──
        venue_pipeline = [
            {"$match": {"created_at": {"$gte": week_ago}, "venue_name": {"$exists": True, "$ne": None}}},
            {"$group": {
                "_id": "$venue_name",
                "count": {"$sum": 1},
                "city": {"$first": "$city"},
                "image": {"$first": "$image_url"}
            }},
            {"$sort": {"count": -1}},
            {"$limit": 5}
        ]
        venues_cursor = db.posts.aggregate(venue_pipeline)
        hot_venues = []
        async for v in venues_cursor:
            if v["_id"]:
                hot_venues.append({
                    "name": v["_id"],
                    "posts_count": v["count"],
                    "city": v.get("city", ""),
                    "image": v.get("image")
                })
        
        # ── Active Foodies (most posts this week) ──
        foodies_pipeline = [
            {"$match": {"created_at": {"$gte": week_ago}}},
            {"$group": {
                "_id": "$user_id",
                "posts_count": {"$sum": 1},
                "user_name": {"$first": "$user_name"},
                "avatar_url": {"$first": "$avatar_url"}
            }},
            {"$sort": {"posts_count": -1}},
            {"$limit": 5}
        ]
        foodies_cursor = db.posts.aggregate(foodies_pipeline)
        active_foodies = []
        async for f in foodies_cursor:
            if f["_id"] and f.get("user_name"):
                active_foodies.append({
                    "user_id": f["_id"],
                    "user_name": f["user_name"],
                    "avatar_url": f.get("avatar_url"),
                    "posts_count": f["posts_count"]
                })
        
        # ── Trending Dishes (dish names from recent posts) ──
        dish_pipeline = [
            {"$match": {"created_at": {"$gte": week_ago}, "dish_name": {"$exists": True, "$ne": None}}},
            {"$group": {
                "_id": "$dish_name",
                "count": {"$sum": 1},
                "image": {"$first": "$image_url"}
            }},
            {"$sort": {"count": -1}},
            {"$limit": 6}
        ]
        dishes_cursor = db.posts.aggregate(dish_pipeline)
        trending_dishes = []
        async for d in dishes_cursor:
            if d["_id"]:
                trending_dishes.append({
                    "dish": d["_id"],
                    "count": d["count"],
                    "image": d.get("image")
                })
        
        # ── Stats Summary ──
        total_posts_today = await db.posts.count_documents({"created_at": {"$gte": day_ago}})
        total_posts_week = await db.posts.count_documents({"created_at": {"$gte": week_ago}})
        
        return {
            "trending_hashtags": trending_hashtags,
            "popular_cuisines": popular_cuisines,
            "hot_venues": hot_venues,
            "active_foodies": active_foodies,
            "trending_dishes": trending_dishes,
            "stats": {
                "posts_today": total_posts_today,
                "posts_this_week": total_posts_week
            }
        }
        
    except Exception as e:
        logger.error(f"What's cooking error: {e}")
        return {
            "trending_hashtags": [],
            "popular_cuisines": [],
            "hot_venues": [],
            "active_foodies": [],
            "trending_dishes": [],
            "stats": {"posts_today": 0, "posts_this_week": 0}
        }
