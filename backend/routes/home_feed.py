from fastapi import APIRouter, Request
from pydantic import BaseModel
from typing import Optional, List
import uuid
import json
import os
import random
import logging
from datetime import datetime, timezone, timedelta
from emergentintegrations.llm.chat import LlmChat, UserMessage
from routes.recommendations import CUISINE_IMAGES, DEFAULT_IMAGES, clean_json_response, get_image
import cache as cache_svc

logger = logging.getLogger(__name__)
router = APIRouter()

EVENT_IMAGES = [
    "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600&q=75",
    "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=600&q=75",
    "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=600&q=75",
    "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=75",
]

DEAL_IMAGES = {
    "Italian": "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=600&q=75",
    "Japanese": "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=600&q=75",
    "Indian": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=75",
    "Mexican": "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?w=600&q=75",
    "default": "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=75",
}


class HomeFeedRequest(BaseModel):
    location: Optional[str] = "Your City"
    user_preferences: Optional[dict] = {}


class EventsRequest(BaseModel):
    location: Optional[str] = "Your City"
    category: Optional[str] = "all"


@router.post("/events/ai")
async def get_ai_events(req: EventsRequest, request: Request):
    location = req.location or "Your City"
    category_filter = req.category or "all"

    ck = cache_svc.cache_key("events", location, {"cat": category_filter} if category_filter != "all" else None)
    cached = cache_svc.get("events", ck)
    if cached:
        logger.info(f"Cache HIT: events:{location}:{category_filter}")
        return cached

    today = datetime.now(timezone.utc).strftime("%B %d, %Y")
    session_id = str(uuid.uuid4())

    system_prompt = (
        "You are FoodQuest AI events curator. "
        "Return ONLY valid JSON with no markdown fences, no extra text. "
        'Format: {"events": [...], "featured": [...2 items from events...]} '
        "Each event: {id (string), title, description, date (ISO date 7-60 days ahead), "
        "endDate (ISO date or null), time, location (venue + area), price (number, 0 if free), "
        "category (Festival|Workshop|Market|Tasting|Popup|Competition), "
        "attendees (number), organizer, featured: bool, tags: [string]}"
    )

    category_line = f" Focus on {category_filter} category events." if category_filter != "all" else ""
    prompt = (
        f"Generate 8 real-sounding food events happening in {location}. Today is {today}.\n"
        f"Events should span the next 2 months.{category_line}\n"
        "Include a diverse mix: food festivals, cooking workshops, wine tastings, street markets, "
        "chef competitions, and restaurant pop-ups. "
        "Make them specific to the local culture and cuisine of the city. "
        "Mark 2 as featured (the most exciting ones). "
        "Prices should be realistic for the city's market (0 for free events)."
    )

    api_key = os.environ.get("EMERGENT_LLM_KEY")
    chat = LlmChat(api_key=api_key, session_id=session_id, system_message=system_prompt).with_model("openai", "gpt-5.2")
    response_text = await chat.send_message(UserMessage(text=prompt))
    cleaned = clean_json_response(response_text)
    data = json.loads(cleaned)

    all_events = data.get("events", [])
    for e in all_events:
        e["image"] = random.choice(EVENT_IMAGES)
        if not e.get("id"):
            e["id"] = f"e_{uuid.uuid4().hex[:8]}"

    data["location"] = location
    # Ensure featured list is populated
    if not data.get("featured"):
        data["featured"] = [e for e in all_events if e.get("featured")][:2]
    else:
        for e in data.get("featured", []):
            e["image"] = random.choice(EVENT_IMAGES)

    cache_svc.set("events", ck, data)
    return data


class DealsRequest(BaseModel):
    location: Optional[str] = "Your City"
    category: Optional[str] = "all"
    user_preferences: Optional[dict] = {}


def _get_personalization_context(user_preferences: dict) -> str:
    parts = []
    cuisines = user_preferences.get("cuisines", [])
    if cuisines:
        parts.append(f"User loves: {', '.join(cuisines[:3])}")
    vibe = user_preferences.get("vibe")
    if vibe and vibe != "all":
        parts.append(f"Preferred vibe: {vibe}")
    dietary = user_preferences.get("dietary")
    if dietary and dietary != "all":
        parts.append(f"Dietary: {dietary}")
    return " | ".join(parts) if parts else "No specific preferences"


@router.post("/home/feed")
async def get_home_feed(req: HomeFeedRequest, request: Request):
    location = req.location or "Your City"
    user_prefs = req.user_preferences or {}
    personalization = _get_personalization_context(user_prefs)

    # Cache only generic (no-preference) requests per city
    is_generic = not user_prefs.get("cuisines") and not user_prefs.get("vibes")
    ck = cache_svc.cache_key("home_feed", location)
    if is_generic:
        cached = cache_svc.get("home_feed", ck)
        if cached:
            logger.info(f"Cache HIT: home_feed:{location}")
            return cached
    today = datetime.now(timezone.utc).strftime("%B %d, %Y")
    session_id = str(uuid.uuid4())

    system_prompt = (
        "You are FoodQuest AI, a global food discovery engine. "
        "Return ONLY valid JSON with no markdown fences, no extra text. "
        'Format: {"restaurants": [...3 items...], "deals": [...3 items...], "events": [...2 items...]} '
        "Restaurant item: {name, cuisine, rating (4.0-5.0), priceRange ($|$$|$$$|$$$$), description, tags: [string], address, openNow: bool} "
        "Deal item: {restaurantName, title, description, originalPrice (number), discountPrice (number), discount (number 10-60), validUntil (ISO date string 30 days ahead), category, cuisine} "
        "Event item: {title, description, date (ISO date 7-30 days ahead), time, location (venue name + area), price (number, 0 if free), category (Festival|Workshop|Market|Tasting|Popup), attendees (number), featured: bool}"
    )

    prompt = (
        f"Generate a personalized home feed for a food lover in {location}. Today is {today}.\n"
        f"Personalization: {personalization}\n\n"
        "Include:\n"
        "- 3 top local restaurants (real or realistic for this city, diverse cuisines)\n"
        "- 3 active food deals (specific discounts at local restaurants, make them compelling)\n"
        "- 2 upcoming food events (festivals, classes, markets happening in this city)\n"
        "All content must be realistic and specific to the user's city and country. "
        "Prices in local currency approximated to USD equivalent."
    )

    api_key = os.environ.get("EMERGENT_LLM_KEY")
    chat = LlmChat(api_key=api_key, session_id=session_id, system_message=system_prompt).with_model("openai", "gpt-5.2")
    response_text = await chat.send_message(UserMessage(text=prompt))
    cleaned = clean_json_response(response_text)
    data = json.loads(cleaned)

    # Assign images
    for r in data.get("restaurants", []):
        r["image"] = get_image(cuisine=r.get("cuisine"))
        r["id"] = f"r_{uuid.uuid4().hex[:8]}"

    for d in data.get("deals", []):
        cuisine = d.get("cuisine", "default")
        d["image"] = DEAL_IMAGES.get(cuisine, DEAL_IMAGES["default"])
        d["id"] = f"d_{uuid.uuid4().hex[:8]}"
        d["purchased"] = random.randint(50, 800)

    for e in data.get("events", []):
        e["image"] = random.choice(EVENT_IMAGES)
        e["id"] = f"e_{uuid.uuid4().hex[:8]}"

    data["location"] = location
    if is_generic:
        cache_svc.set("home_feed", ck, data)
    return data


@router.post("/deals/ai")
async def get_ai_deals(req: DealsRequest, request: Request):
    location = req.location or "Your City"
    category_filter = req.category or "all"
    personalization = _get_personalization_context(req.user_preferences or {})

    # Cache generic deals per city + category
    is_generic = not (req.user_preferences or {}).get("cuisines")
    ck = cache_svc.cache_key("deals", location, {"cat": category_filter} if category_filter != "all" else None)
    if is_generic:
        cached = cache_svc.get("deals", ck)
        if cached:
            logger.info(f"Cache HIT: deals:{location}:{category_filter}")
            return cached

    today = datetime.now(timezone.utc).strftime("%B %d, %Y")
    session_id = str(uuid.uuid4())

    system_prompt = (
        "You are FoodQuest AI deals engine. "
        "Return ONLY valid JSON with no markdown fences, no extra text. "
        'Format: {"deals": [...], "stats": {"total": number, "avgSavings": number, "totalSold": number}} '
        "Each deal: {id (string), restaurantName, title, description, originalPrice (number), discountPrice (number), "
        "discount (number 15-60), validUntil (ISO date 2-60 days ahead), purchased (number), "
        "category (Food & Dining|Fine Dining|Street Food|Brunch & Cafe|Cocktail Bar|Desserts), "
        "cuisine, terms, tags: [string]}"
    )

    category_line = f" Focus on {category_filter} category." if category_filter != "all" else ""
    prompt = (
        f"Generate 8 compelling restaurant deals currently available in {location}. Today is {today}.\n"
        f"Personalization: {personalization}{category_line}\n\n"
        "Make deals realistic and specific to this city's restaurant scene. "
        "Include a mix of cuisines and price points. "
        "Deals should sound genuinely attractive (e.g., '50% Off Omakase for Two', 'Free Dessert with any Main'). "
        "Vary discount amounts from 15% to 55%."
    )

    api_key = os.environ.get("EMERGENT_LLM_KEY")
    chat = LlmChat(api_key=api_key, session_id=session_id, system_message=system_prompt).with_model("openai", "gpt-5.2")
    response_text = await chat.send_message(UserMessage(text=prompt))
    cleaned = clean_json_response(response_text)
    data = json.loads(cleaned)

    for d in data.get("deals", []):
        cuisine = d.get("cuisine", "default")
        d["image"] = DEAL_IMAGES.get(cuisine, DEAL_IMAGES["default"])
        if not d.get("id"):
            d["id"] = f"d_{uuid.uuid4().hex[:8]}"

    data["location"] = location
    if is_generic:
        cache_svc.set("deals", ck, data)
    return data


FOODIE_FEED_IMAGES = [
    "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=600&q=75",
    "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=600&q=75",
    "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=600&q=75",
    "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=600&q=75",
    "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&q=75",
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=75",
    "https://images.unsplash.com/photo-1612874742237-6526221588e3?w=600&q=75",
    "https://images.unsplash.com/photo-1476124369491-c01904ad0c77?w=600&q=75",
]


@router.post("/home/foodie-feed")
async def get_ai_foodie_feed(req: HomeFeedRequest, request: Request):
    """Generate AI social food posts local to the user's city."""
    location = req.location or "Your City"

    ck = cache_svc.cache_key("foodie_feed", location)
    cached = cache_svc.get("foodie_feed", ck)
    if cached:
        logger.info(f"Cache HIT: foodie_feed:{location}")
        return cached

    session_id = str(uuid.uuid4())

    system_prompt = (
        "You are FoodQuest social content generator. "
        "Return ONLY valid JSON with no markdown fences, no extra text. "
        'Format: {"posts": [...6 items...]} '
        "Each post: {id (string), userName (string), userHandle (string starting with @), "
        "userAvatar (URL like https://i.pravatar.cc/150?img=N where N is 1-70), "
        "restaurantName (string), locationArea (neighborhood/district), "
        "caption (1-2 sentences with food emoji, enthusiastic and personal), "
        "cuisine (string), likes (number 50-2000), comments (number 5-150), "
        "timestamp (ISO datetime within last 7 days)}"
    )

    prompt = (
        f"Generate 6 authentic social media food posts from local food lovers in {location}.\n"
        "Each post should:\n"
        "- Mention a specific dish and real-feeling restaurant name in that city\n"
        "- Reference a specific neighborhood or district of the city\n"
        "- Have a diverse, locally-appropriate name for the user\n"
        "- Feel genuine — not promotional, like a real person's Instagram/TikTok\n"
        "- Include 1-2 relevant food emojis in the caption\n"
        "Make the food culture feel authentic to the local cuisine and dining habits."
    )

    api_key = os.environ.get("EMERGENT_LLM_KEY")
    chat = LlmChat(
        api_key=api_key, session_id=session_id, system_message=system_prompt
    ).with_model("openai", "gpt-5.2")
    response_text = await chat.send_message(UserMessage(text=prompt))
    cleaned = clean_json_response(response_text)
    data = json.loads(cleaned)

    posts = data.get("posts", [])
    for i, post in enumerate(posts):
        # Match image to the post's cuisine for relevance
        cuisine = (post.get("cuisine") or "").strip()
        post["image"] = get_image(cuisine=cuisine)
        if not post.get("id"):
            post["id"] = f"p_{uuid.uuid4().hex[:8]}"

    data["location"] = location
    cache_svc.set("foodie_feed", ck, data)
    return data
