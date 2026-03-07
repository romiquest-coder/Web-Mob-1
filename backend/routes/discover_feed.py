"""
Discover Feed — Hybrid AI + Real User Content Feed
Strategy: 60-80% real user FoodCards when available, 20-40% AI-generated fill.
Transparent labeling: image_source = "user" | "ai_generated"
"""
import os
import json
import logging
import re
from datetime import datetime, timezone
from fastapi import APIRouter, Request, Query
from typing import Optional
from emergentintegrations.llm.chat import LlmChat, UserMessage

logger = logging.getLogger(__name__)
router = APIRouter()

EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY", "")


async def _get_user_context(db, user_id: str) -> dict:
    ctx = {"cuisines": [], "vibes": [], "recent_quests": 0, "streak": 0}
    try:
        posts = await db.posts.find({"user_id": user_id}, {"cuisine": 1, "_id": 0}).sort("created_at", -1).limit(20).to_list(20)
        ctx["cuisines"] = list(set(p.get("cuisine", "") for p in posts if p.get("cuisine")))[:5]
        streak = await db.user_streaks.find_one({"user_id": user_id}, {"_id": 0})
        if streak:
            ctx["streak"] = streak.get("current_streak", 0)
            ctx["recent_quests"] = streak.get("total_verified", 0)
    except Exception:
        pass
    return ctx


async def _fetch_real_cards(db, location: str, filters: dict, exclude_titles: list, limit: int) -> list:
    """Fetch real user-posted FoodCards that match filters. Authenticity first."""
    query = {"privacy": "public", "image_url": {"$exists": True, "$ne": ""}}

    # Location matching
    if location:
        loc_part = location.split(",")[0].strip()
        if loc_part:
            query["$or"] = [
                {"city": {"$regex": re.escape(loc_part), "$options": "i"}},
                {"location": {"$regex": re.escape(loc_part), "$options": "i"}},
                {"venue_name": {"$regex": re.escape(loc_part), "$options": "i"}},
            ]

    # Filter matching
    if filters.get("cuisine"):
        query["cuisine"] = {"$regex": re.escape(filters["cuisine"]), "$options": "i"}
    if filters.get("vibe"):
        query["vibe"] = {"$regex": re.escape(filters["vibe"]), "$options": "i"}

    # Exclude already-seen
    if exclude_titles:
        query["caption"] = {"$nin": exclude_titles}

    # Fetch from posts + food_cards collections
    posts = await db.posts.find(query, {"_id": 0}).sort("likes_count", -1).limit(limit).to_list(limit)
    cards_query = dict(query)
    cards_query.pop("privacy", None)
    food_cards = await db.food_cards.find(cards_query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)

    real_items = []
    seen = set()
    for src, items in [("posts", posts), ("food_cards", food_cards)]:
        for c in items:
            title = c.get("caption", c.get("dish_name", ""))[:50]
            if title in seen:
                continue
            seen.add(title)
            real_items.append({
                "type": "user_foodcard",
                "title": title or c.get("venue_name", "FoodCard"),
                "description": c.get("caption", c.get("description", "")),
                "cuisine": c.get("cuisine", ""),
                "vibe": c.get("vibe", ""),
                "diet_tags": c.get("dietary_tags", []),
                "location_hint": c.get("city", c.get("location", "")),
                "why_for_user": "Shared by the community",
                "action_cta": "Explore",
                "image_url": c.get("image_url", ""),
                "image_source": "user",
                "post_id": c.get("post_id", c.get("card_id", "")),
                "user_name": c.get("user_name", "Foodie"),
                "user_avatar": c.get("user_avatar", ""),
                "user_id": c.get("user_id", ""),
                "likes_count": c.get("likes_count", c.get("likes", 0)),
                "verified": c.get("verification_status") == "Verified" or c.get("verified", False),
            })

    return real_items[:limit]


async def _generate_ai_batch(location: str, filters: dict, user_context: dict, exclude_titles: list, count: int = 6) -> list:
    """Generate AI recommendations via Gemini to fill gaps."""
    cuisine_pref = ", ".join(user_context.get("cuisines", [])) or "diverse"
    vibe_pref = ", ".join(user_context.get("vibes", [])) or "any"
    streak = user_context.get("streak", 0)

    filter_str = ""
    if filters.get("vibe"):
        filter_str += f"Vibe: {filters['vibe']}. "
    if filters.get("cuisine"):
        filter_str += f"Cuisine: {filters['cuisine']}. "
    if filters.get("diet"):
        filter_str += f"Dietary: {filters['diet']}. "

    exclude_str = ", ".join(exclude_titles[:15]) if exclude_titles else "none"

    prompt = f"""You are the FoodQuest AI curator for global food discoveries.

User location: {location or 'unknown — use global highlights'}
Filters: {filter_str or 'none'}
User history: Loves {cuisine_pref}, vibes: {vibe_pref}, {streak}-day streak
Avoid duplicates: {exclude_str}

Create exactly {count} diverse food recommendations. Variety in cuisine, price, type.
Output ONLY a valid JSON array. No markdown.

Each object:
{{
  "type": "hidden_gem" | "quest_idea" | "trending_dish" | "nearby_spot",
  "title": "Catchy title (max 6 words)",
  "description": "1-2 engaging sentences",
  "cuisine": "Cuisine",
  "vibe": "Vibe tag",
  "diet_tags": [],
  "location_hint": "Area based on user location",
  "why_for_user": "1 sentence personalization",
  "action_cta": "Explore" | "Start Quest" | "Verify & Repost"
}}"""

    try:
        chat = LlmChat(api_key=EMERGENT_KEY, session_id=f"discover_{os.urandom(4).hex()}")
        chat = chat.with_model("gemini", "gemini-2.5-flash")
        result = await chat.send_message(UserMessage(content=prompt))
        text = result.text.strip()
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()
        items = json.loads(text)
        if isinstance(items, list):
            for item in items:
                item["image_source"] = "ai_generated"
                item["ai_disclosure"] = "AI-generated preview — upload your real photo to verify!"
            return items[:count]
    except Exception as e:
        logger.error(f"AI batch generation failed: {e}")

    # Fallback
    return [
        {"type": "hidden_gem", "title": f"Hidden Gem in {location or 'your area'}", "description": "A local favorite waiting to be found.", "cuisine": "Various", "vibe": "Adventurous", "diet_tags": [], "location_hint": location or "nearby", "why_for_user": "Perfect for exploring", "action_cta": "Explore", "image_source": "ai_generated", "ai_disclosure": "AI-generated suggestion"},
    ]


@router.get("")
async def get_discover_feed(
    request: Request,
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=20),
    location: str = Query(""),
    tab: str = Query("for_you"),
    vibe: str = Query(""),
    cuisine: str = Query(""),
    diet: str = Query(""),
    exclude: str = Query(""),
):
    db = request.app.state.db

    user_context = {"cuisines": [], "vibes": [], "recent_quests": 0, "streak": 0}
    user_id = None
    try:
        from routes.auth import get_user_from_request
        user = await get_user_from_request(request)
        user_id = user["user_id"]
        user_context = await _get_user_context(db, user_id)
    except Exception:
        pass

    effective_location = location
    if tab == "global":
        effective_location = ""
    elif tab == "nearby" and not location:
        effective_location = "nearby"

    filters = {"vibe": vibe, "cuisine": cuisine, "diet": diet}
    exclude_titles = [t.strip() for t in exclude.split(",") if t.strip()]

    # ── HYBRID LOGIC: Real first, AI fill ──
    # Step 1: Fetch real user FoodCards (target 60-80%)
    real_target = max(6, int(limit * 0.7))
    real_cards = await _fetch_real_cards(db, effective_location, filters, exclude_titles, real_target)

    # Step 2: Calculate AI fill needed (20-40%)
    ai_needed = max(2, limit - len(real_cards))

    # Step 3: Generate AI recommendations to fill gaps
    real_titles = [c["title"] for c in real_cards]
    ai_items = await _generate_ai_batch(
        effective_location, filters, user_context,
        exclude_titles + real_titles, count=ai_needed
    )

    # Step 4: Interleave — real cards at positions 1,2,4,5,7,8... AI at 3,6,9...
    combined = []
    real_idx, ai_idx = 0, 0
    for i in range(len(real_cards) + len(ai_items)):
        if i % 3 == 2 and ai_idx < len(ai_items):
            combined.append(ai_items[ai_idx])
            ai_idx += 1
        elif real_idx < len(real_cards):
            combined.append(real_cards[real_idx])
            real_idx += 1
        elif ai_idx < len(ai_items):
            combined.append(ai_items[ai_idx])
            ai_idx += 1

    return {
        "items": combined[:limit + 5],
        "page": page,
        "has_more": len(ai_items) >= 2 or len(real_cards) >= real_target,
        "tab": tab,
        "location": location,
        "mix": {
            "real_count": len(real_cards),
            "ai_count": len(ai_items),
            "real_pct": round(len(real_cards) / max(1, len(combined)) * 100),
        },
    }


@router.post("/feedback")
async def submit_feedback(request: Request):
    db = request.app.state.db
    try:
        from routes.auth import get_user_from_request
        user = await get_user_from_request(request)
        body = await request.json()
        await db.discover_feedback.insert_one({
            "user_id": user["user_id"],
            "item_title": body.get("title", ""),
            "action": body.get("action", "skip"),
            "image_source": body.get("image_source", "unknown"),
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        return {"status": "ok"}
    except Exception:
        return {"status": "ok"}
