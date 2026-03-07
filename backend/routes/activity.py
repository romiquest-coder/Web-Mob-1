from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
import uuid
import json
import os
from emergentintegrations.llm.chat import LlmChat, UserMessage
from routes.recommendations import clean_json_response

router = APIRouter(prefix="/activity")


class ActivityEvent(BaseModel):
    event_type: str  # search | view_recommendation | view_deal | view_event | save_dish
    data: Optional[dict] = {}


async def _get_user_id(request: Request) -> Optional[str]:
    """Silently try to get user_id from session — never raises."""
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


@router.post("")
async def log_activity(event: ActivityEvent, request: Request):
    """Log user activity — works for both authenticated and anonymous users."""
    db = request.app.state.db
    user_id = await _get_user_id(request)

    doc = {
        "event_id": f"act_{uuid.uuid4().hex[:12]}",
        "user_id": user_id,
        "event_type": event.event_type,
        "data": event.data,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    await db.user_activity.insert_one(doc)
    return {"logged": True}


@router.get("/summary")
async def get_activity_summary(request: Request):
    """Return derived taste profile: top cuisines, vibes, recent locations."""
    user_id = await _get_user_id(request)
    if not user_id:
        return {"top_cuisines": [], "top_vibes": [], "recent_locations": [], "activity_count": 0}

    db = request.app.state.db

    activities = await db.user_activity.find(
        {"user_id": user_id}, {"_id": 0}
    ).sort("timestamp", -1).to_list(200)

    foodlist_items = await db.foodlist.find(
        {"user_id": user_id}, {"_id": 0, "cuisine": 1, "vibe": 1}
    ).to_list(100)

    cuisine_counts: dict = {}
    vibe_counts: dict = {}
    locations: list = []

    # Foodlist items weighted 2x (explicit saves = stronger signal)
    for item in foodlist_items:
        if item.get("cuisine"):
            cuisine_counts[item["cuisine"]] = cuisine_counts.get(item["cuisine"], 0) + 2
        if item.get("vibe"):
            vibe_counts[item["vibe"]] = vibe_counts.get(item["vibe"], 0) + 2

    for act in activities:
        d = act.get("data", {})
        if d.get("cuisine"):
            cuisine_counts[d["cuisine"]] = cuisine_counts.get(d["cuisine"], 0) + 1
        if d.get("vibe"):
            vibe_counts[d["vibe"]] = vibe_counts.get(d["vibe"], 0) + 1
        if d.get("location"):
            locations.append(d["location"])

    top_cuisines = sorted(cuisine_counts, key=cuisine_counts.get, reverse=True)[:5]  # type: ignore
    top_vibes = sorted(vibe_counts, key=vibe_counts.get, reverse=True)[:3]  # type: ignore
    recent_locations = list(dict.fromkeys(locations))[:5]

    # Collect recent searches for display
    recent_searches = [
        {
            "comfort": a.get("data", {}).get("comfort", "dine-out"),
            "cuisine": a.get("data", {}).get("cuisine"),
            "vibe": a.get("data", {}).get("vibe"),
            "location": a.get("data", {}).get("location"),
            "timestamp": a.get("timestamp"),
        }
        for a in activities
        if a.get("event_type") == "search"
    ][:5]

    total_searches = sum(1 for a in activities if a.get("event_type") == "search")

    return {
        "top_cuisines": top_cuisines,
        "top_vibes": top_vibes,
        "recent_locations": recent_locations,
        "recent_searches": recent_searches,
        "activity_count": len(activities),
        "total_searches": total_searches,
        "saves_count": len(foodlist_items),
    }


@router.get("/metrics")
async def get_activity_metrics(request: Request):
    user_id = await _get_user_id(request)
    if not user_id:
        return {
            "posts_count": 0,
            "reviews_count": 0,
            "comments_count": 0,
            "foodlist_count": 0,
            "recipes_count": 0,
        }

    db = request.app.state.db
    posts_count = await db.posts.count_documents({"user_id": user_id})
    reviews_count = await db.reviews.count_documents({"user_id": user_id})
    comments_count = await db.comments.count_documents({"user_id": user_id})
    rec_comments_count = await db.user_activity.count_documents({
        "user_id": user_id,
        "event_type": "comment",
        "data.context": "recommendation",
    })
    comments_count = comments_count + rec_comments_count
    foodlist_count = await db.foodlist.count_documents({"user_id": user_id})
    recipes_count = await db.foodlist.count_documents({
        "user_id": user_id,
        "$or": [
            {"is_recipe": True},
            {"source_mode": {"$in": ["cook-at-home", "meal-plan"]}},
        ],
    })

    return {
        "posts_count": posts_count,
        "reviews_count": reviews_count,
        "comments_count": comments_count,
        "foodlist_count": foodlist_count,
        "recipes_count": recipes_count,
    }


@router.get("/taste-profile")
async def get_taste_profile(request: Request):
    """AI-generated food personality badge based on user's activity + foodlist."""
    user_id = await _get_user_id(request)
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    db = request.app.state.db

    activities = await db.user_activity.find(
        {"user_id": user_id}, {"_id": 0}
    ).sort("timestamp", -1).to_list(200)

    foodlist_items = await db.foodlist.find(
        {"user_id": user_id}, {"_id": 0, "cuisine": 1, "vibe": 1}
    ).to_list(100)

    cuisine_counts: dict = {}
    vibe_counts: dict = {}
    search_count = 0
    recent_searches = []

    for item in foodlist_items:
        if item.get("cuisine"):
            cuisine_counts[item["cuisine"]] = cuisine_counts.get(item["cuisine"], 0) + 2
        if item.get("vibe"):
            vibe_counts[item["vibe"]] = vibe_counts.get(item["vibe"], 0) + 2

    for act in activities:
        d = act.get("data", {})
        if d.get("cuisine"):
            cuisine_counts[d["cuisine"]] = cuisine_counts.get(d["cuisine"], 0) + 1
        if d.get("vibe"):
            vibe_counts[d["vibe"]] = vibe_counts.get(d["vibe"], 0) + 1
        if act.get("event_type") == "search":
            search_count += 1
            if len(recent_searches) < 6:
                recent_searches.append({
                    "comfort": d.get("comfort", "dine-out"),
                    "cuisine": d.get("cuisine"),
                    "vibe": d.get("vibe"),
                    "location": d.get("location"),
                    "timestamp": act.get("timestamp"),
                })

    top_cuisines = sorted(cuisine_counts, key=cuisine_counts.get, reverse=True)[:5]  # type: ignore
    top_vibes = sorted(vibe_counts, key=vibe_counts.get, reverse=True)[:3]  # type: ignore

    base_stats = {
        "top_cuisines": top_cuisines,
        "top_vibes": top_vibes,
        "recent_searches": recent_searches,
        "total_searches": search_count,
        "total_saves": len(foodlist_items),
        "activity_count": len(activities),
    }

    # New users — no AI call needed
    if not activities and not foodlist_items:
        return {
            **base_stats,
            "badge": "New Explorer",
            "description": "Start saving dishes and exploring recommendations to unlock your food personality!",
            "personality": "explorer",
            "emoji": "🌟",
        }

    context = (
        f"Top cuisines: {', '.join(top_cuisines) if top_cuisines else 'varied'}. "
        f"Top vibes: {', '.join(top_vibes) if top_vibes else 'diverse'}. "
        f"Saved {len(foodlist_items)} dishes. Made {search_count} food searches."
    )

    session_id = str(uuid.uuid4())
    system_prompt = (
        "You are a food personality analyzer. Return ONLY valid JSON. No markdown. "
        'Format: {"badge": string (fun food label, max 4 words), "description": string (1 sentence, 2nd person "You..."), '
        '"personality": string (adventurous|comfort-seeker|health-conscious|explorer|social-foodie|fine-diner), '
        '"emoji": string (1 relevant food emoji)}'
    )
    prompt = (
        f"Generate a fun food personality badge for this user.\nData: {context}\n\n"
        "Make the badge creative and specific to their preferences "
        "(e.g. 'Ramen Night Obsessive', 'Mediterranean Soul Searcher', 'Spice Route Adventurer', 'Brunch Queen'). "
        "Badge must be ≤4 words. Description starts with 'You'."
    )

    api_key = os.environ.get("EMERGENT_LLM_KEY")
    chat = LlmChat(
        api_key=api_key, session_id=session_id, system_message=system_prompt
    ).with_model("openai", "gpt-5.2")
    response_text = await chat.send_message(UserMessage(text=prompt))
    cleaned = clean_json_response(response_text)
    ai_data = json.loads(cleaned)

    return {**base_stats, **ai_data}
