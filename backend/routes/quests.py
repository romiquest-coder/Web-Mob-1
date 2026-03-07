"""
AI Daily Quests — Gamification System
Endpoints:
  GET  /api/quests/daily      — Get today's quest for user (generates via Gemini if needed)
  POST /api/quests/respond     — Submit response (verify/discard/unsure)
  GET  /api/quests/streak      — Get user's streak + badges
  GET  /api/quests/leaderboard — Local area leaderboard
  PUT  /api/quests/settings    — Update quest opt-in settings
"""
import os
import logging
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional
from emergentintegrations.llm.chat import LlmChat, UserMessage

logger = logging.getLogger(__name__)
router = APIRouter()

EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY", "")


async def _generate_quest(city: str = "your city") -> dict:
    """Generate a daily quest using Gemini — TEXT ONLY, no images."""
    try:
        chat = LlmChat(api_key=EMERGENT_KEY, session_id=f"quest_{os.urandom(4).hex()}")
        chat = chat.with_model("gemini", "gemini-2.5-flash")

        prompt = f"""You are FoodQuest's AI Daily Quest generator — a GLOBAL food discovery platform.
Create ONE fun, geo-tailored food quest for someone in {city}.

Rules:
- Text-only blurb (2-3 sentences max). NO image references.
- Suggest a FOOD TYPE, not a specific restaurant name.
- Include sensory details (crispy, tangy, steamy, etc.)
- Make it culturally relevant to the location (local dishes, street food, seasonal items)
- Add a playful challenge angle
- Return JSON only:
{{"title": "short catchy title (5 words max)", "blurb": "the quest description", "cuisine": "cuisine type", "vibe": "mood/vibe", "difficulty": "easy|medium|hard", "tag": "Quest|Challenge|AI Pick"}}"""

        result = await chat.send_message(UserMessage(content=prompt))
        text = result.text.strip()
        # Parse JSON from response
        import json
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()
        return json.loads(text)
    except Exception as e:
        logger.error(f"Quest generation failed: {e}")
        return {
            "title": "Local Food Explorer",
            "blurb": f"Discover something new in {city} today — try a dish you've never had before. Upload a photo to verify!",
            "cuisine": "Any",
            "vibe": "Adventurous",
            "difficulty": "easy",
            "tag": "Quest"
        }


@router.get("/daily")
async def get_daily_quest(request: Request, city: str = ""):
    """Get today's quest. Generates via Gemini if none exists for today."""
    db = request.app.state.db
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    # Use provided city or try to detect from user profile
    if not city:
        try:
            from routes.auth import get_user_from_request
            user = await get_user_from_request(request)
            city = user.get("city", "") or user.get("location", {}).get("city", "") or ""
        except Exception:
            pass
    if not city:
        city = "your city"

    # Check if quest already exists for today + city
    existing = await db.daily_quests.find_one(
        {"date": today, "city": city.lower()},
        {"_id": 0}
    )
    if existing:
        return existing

    # Generate new quest
    quest_data = await _generate_quest(city)
    quest = {
        "quest_id": f"quest_{today}_{city.lower().replace(' ', '_')}_{os.urandom(3).hex()}",
        "date": today,
        "city": city.lower(),
        "title": quest_data.get("title", "Daily Food Quest"),
        "blurb": quest_data.get("blurb", "Try something new today!"),
        "cuisine": quest_data.get("cuisine", "Any"),
        "vibe": quest_data.get("vibe", "Adventurous"),
        "difficulty": quest_data.get("difficulty", "easy"),
        "tag": quest_data.get("tag", "Quest"),
        "disclosure": "AI-suggested idea only - not representative of any real dish. Verify with your own experience!",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "responses_count": 0,
        "verified_count": 0,
    }
    # Let MongoDB auto-generate _id, don't include it in quest response
    await db.daily_quests.insert_one(quest.copy())
    return quest


class QuestResponseRequest(BaseModel):
    quest_id: str
    action: str  # "verify" | "discard" | "unsure"
    photo_url: Optional[str] = None
    notes: Optional[str] = None


@router.post("/respond")
async def respond_to_quest(req: QuestResponseRequest, request: Request):
    """Submit user response to a quest: verify (with photo), discard, or unsure."""
    db = request.app.state.db
    # Get user from auth
    from routes.auth import get_user_from_request
    user = await get_user_from_request(request)
    if not user:
        raise HTTPException(status_code=401, detail="Sign in to respond to quests")

    user_id = user["user_id"]
    now = datetime.now(timezone.utc)

    if req.action == "verify" and not req.photo_url:
        raise HTTPException(status_code=400, detail="Photo required to verify a quest")

    # Check for duplicate
    existing = await db.quest_responses.find_one(
        {"quest_id": req.quest_id, "user_id": user_id},
        {"_id": 0}
    )
    if existing:
        raise HTTPException(status_code=409, detail="Already responded to this quest")

    response_doc = {
        "response_id": f"qr_{os.urandom(6).hex()}",
        "quest_id": req.quest_id,
        "user_id": user_id,
        "user_name": user.get("name", "Foodie"),
        "user_avatar": user.get("picture"),
        "action": req.action,
        "photo_url": req.photo_url if req.action == "verify" else None,
        "notes": req.notes,
        "verified": req.action == "verify",
        "badge": "verified" if req.action == "verify" else ("unverified" if req.action == "unsure" else None),
        "disclosure": "Unverified AI concept - actual results may vary." if req.action == "unsure" else None,
        "created_at": now.isoformat(),
    }
    # Let MongoDB auto-generate _id
    await db.quest_responses.insert_one(response_doc.copy())

    # Update quest counts
    update = {"$inc": {"responses_count": 1}}
    if req.action == "verify":
        update["$inc"]["verified_count"] = 1
    await db.daily_quests.update_one({"quest_id": req.quest_id}, update)

    # Update streak
    await _update_streak(db, user_id, req.action)

    # Get nudge message
    nudge = None
    if req.action == "discard":
        nudge = "Skipped! Tomorrow's quest awaits — maybe Thai street eats?"
    elif req.action == "unsure":
        nudge = "Shared as AI idea — untested. Try it for real to earn your streak!"
    elif req.action == "verify":
        streak = await _get_streak(db, user_id)
        nudge = f"Verified! {streak['current_streak']}-day streak {'🔥' * min(streak['current_streak'], 5)}"

    return {"status": "ok", "badge": response_doc["badge"], "nudge": nudge}


async def _update_streak(db, user_id: str, action: str):
    """Update user's quest streak. Only 'verify' counts toward streaks."""
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    yesterday = (datetime.now(timezone.utc) - timedelta(days=1)).strftime("%Y-%m-%d")

    streak_doc = await db.user_streaks.find_one({"user_id": user_id})

    if not streak_doc:
        streak_doc = {
            "user_id": user_id,
            "current_streak": 0,
            "longest_streak": 0,
            "total_verified": 0,
            "total_quests": 0,
            "last_verified_date": None,
            "badges": [],
        }
        await db.user_streaks.insert_one(streak_doc)

    update = {"$inc": {"total_quests": 1}}

    if action == "verify":
        update["$inc"]["total_verified"] = 1
        last_date = streak_doc.get("last_verified_date")

        if last_date == today:
            pass  # Already verified today
        elif last_date == yesterday:
            # Continue streak
            new_streak = streak_doc.get("current_streak", 0) + 1
            update["$set"] = {
                "current_streak": new_streak,
                "last_verified_date": today,
                "longest_streak": max(streak_doc.get("longest_streak", 0), new_streak),
            }
            # Award badges
            badges = list(streak_doc.get("badges", []))
            if new_streak >= 3 and "3-day-streak" not in badges:
                badges.append("3-day-streak")
            if new_streak >= 7 and "quest-master" not in badges:
                badges.append("quest-master")
            if new_streak >= 30 and "legendary-foodie" not in badges:
                badges.append("legendary-foodie")
            update["$set"]["badges"] = badges
        else:
            # Streak broken — restart
            update["$set"] = {
                "current_streak": 1,
                "last_verified_date": today,
            }

    await db.user_streaks.update_one({"user_id": user_id}, update, upsert=True)


async def _get_streak(db, user_id: str) -> dict:
    doc = await db.user_streaks.find_one({"user_id": user_id}, {"_id": 0})
    return doc or {"current_streak": 0, "longest_streak": 0, "total_verified": 0, "total_quests": 0, "badges": []}


@router.get("/streak")
async def get_streak(request: Request):
    """Get user's streak, badges, and quest stats."""
    from routes.auth import get_user_from_request
    user = await get_user_from_request(request)
    if not user:
        raise HTTPException(status_code=401, detail="Sign in to view streaks")
    db = request.app.state.db
    streak = await _get_streak(db, user["user_id"])

    badge_labels = {
        "3-day-streak": {"label": "3-Day Streak", "emoji": "🔥", "color": "orange"},
        "quest-master": {"label": "Quest Master", "emoji": "👑", "color": "gold"},
        "legendary-foodie": {"label": "Legendary Foodie", "emoji": "⭐", "color": "purple"},
    }
    badges_display = [
        {**badge_labels.get(b, {"label": b, "emoji": "🏅", "color": "gray"}), "id": b}
        for b in streak.get("badges", [])
    ]

    return {
        "current_streak": streak.get("current_streak", 0),
        "longest_streak": streak.get("longest_streak", 0),
        "total_verified": streak.get("total_verified", 0),
        "total_quests": streak.get("total_quests", 0),
        "badges": badges_display,
    }


@router.get("/leaderboard")
async def get_leaderboard(request: Request, city: str = "", limit: int = 10):
    """Local area leaderboard — most verified quests."""
    db = request.app.state.db
    pipeline = [
        {"$match": {"verified": True}},
        {"$group": {
            "_id": "$user_id",
            "verified_count": {"$sum": 1},
            "user_name": {"$last": "$user_name"},
            "user_avatar": {"$last": "$user_avatar"},
        }},
        {"$sort": {"verified_count": -1}},
        {"$limit": limit},
        {"$project": {"_id": 0, "user_id": "$_id", "verified_count": 1, "user_name": 1, "user_avatar": 1}},
    ]
    leaders = await db.quest_responses.aggregate(pipeline).to_list(limit)
    return {"city": city, "leaders": leaders}


class QuestSettingsRequest(BaseModel):
    daily_quests_enabled: bool = True
    notification_time: str = "08:00"  # HH:MM


@router.put("/settings")
async def update_quest_settings(req: QuestSettingsRequest, request: Request):
    """Update user's quest notification preferences."""
    from routes.auth import get_user_from_request
    user = await get_user_from_request(request)
    if not user:
        raise HTTPException(status_code=401, detail="Sign in to update settings")
    db = request.app.state.db
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {
            "quest_settings": {
                "daily_quests_enabled": req.daily_quests_enabled,
                "notification_time": req.notification_time,
            }
        }}
    )
    return {"status": "ok", "settings": req.dict()}


@router.get("/feed")
async def get_quest_feed(request: Request, limit: int = 20):
    """Get recent verified quest responses for the AI Quests carousel."""
    db = request.app.state.db
    responses = await db.quest_responses.find(
        {"action": {"$in": ["verify", "unsure"]}},
        {"_id": 0}
    ).sort("created_at", -1).to_list(limit)

    # Enrich with quest data
    quest_ids = list(set(r["quest_id"] for r in responses))
    quests = {}
    if quest_ids:
        cursor = db.daily_quests.find({"quest_id": {"$in": quest_ids}}, {"_id": 0})
        async for q in cursor:
            quests[q["quest_id"]] = q

    for r in responses:
        q = quests.get(r["quest_id"], {})
        r["quest_title"] = q.get("title", "")
        r["quest_blurb"] = q.get("blurb", "")
        r["quest_tag"] = q.get("tag", "Quest")

    return {"items": responses}


# ── Global Quest Cron — pre-generate quests for multiple cities ──────────────

MAJOR_CITIES = [
    "Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide",
    "London", "New York", "Los Angeles", "Tokyo", "Singapore",
    "Dubai", "Mumbai", "Bangkok", "Paris", "Berlin",
]

@router.post("/cron/generate")
async def cron_generate_quests(request: Request):
    """Pre-generate daily quests for all major cities. Call from cron/scheduler."""
    db = request.app.state.db
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    generated = []
    skipped = []

    for city in MAJOR_CITIES:
        existing = await db.daily_quests.find_one({"date": today, "city": city.lower()})
        if existing:
            skipped.append(city)
            continue
        quest_data = await _generate_quest(city)
        quest = {
            "quest_id": f"quest_{today}_{city.lower().replace(' ', '_')}_{os.urandom(3).hex()}",
            "date": today,
            "city": city.lower(),
            "title": quest_data.get("title", "Daily Food Quest"),
            "blurb": quest_data.get("blurb", "Try something new today!"),
            "cuisine": quest_data.get("cuisine", "Any"),
            "vibe": quest_data.get("vibe", "Adventurous"),
            "difficulty": quest_data.get("difficulty", "easy"),
            "tag": quest_data.get("tag", "Quest"),
            "disclosure": "AI-suggested idea only - not representative of any real dish. Verify with your own experience!",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "responses_count": 0,
            "verified_count": 0,
        }
        await db.daily_quests.insert_one(quest.copy())
        generated.append(city)

    # Send push notifications for generated quests
    push_sent = 0
    if generated:
        try:
            from routes.push_notifications import send_push_to_city
            for city in generated:
                quest_doc = await db.daily_quests.find_one({"date": today, "city": city.lower()}, {"_id": 0})
                if quest_doc:
                    count = await send_push_to_city(
                        db, city,
                        f"Daily Quest: {quest_doc['title']}",
                        quest_doc['blurb'][:100],
                        "/"
                    )
                    push_sent += count
        except Exception as e:
            logger.warning(f"Push notification failed: {e}")

    return {"date": today, "generated": generated, "skipped": skipped, "total": len(generated), "push_sent": push_sent}
