"""
Surprise Me — Unified wildcard discovery endpoint
Returns 3 sections (dine-out, order-in, prepare-it) with hybrid real+AI cards.
Endpoint: GET /api/surprise-me?location=X&vibe=&cuisine=&diet=
"""
import os
import json
import logging
import re
import asyncio
from datetime import datetime, timezone
from fastapi import APIRouter, Request, Query
from emergentintegrations.llm.chat import LlmChat, UserMessage

logger = logging.getLogger(__name__)
router = APIRouter()
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY", "")

SECTIONS = [
    {"key": "dine-out", "theme": "Step out and discover something new near you", "bias": "nearby hidden gems, quest challenges, trending local spots"},
    {"key": "order-in", "theme": "Craving hits? Get it delivered fast", "bias": "quick delivery, popular cuisines, convenience, speed"},
    {"key": "prepare-it", "theme": "Cook something exciting at home tonight", "bias": "simple recipes, pantry staples, home-cook twists, ingredient hacks"},
]


async def _fetch_real_cards_for_mode(db, mode: str, location: str, filters: dict, limit: int = 4) -> list:
    query = {"privacy": "public", "image_url": {"$exists": True, "$ne": ""}}
    if location:
        loc_part = location.split(",")[0].strip()
        if loc_part:
            query["$or"] = [
                {"city": {"$regex": re.escape(loc_part), "$options": "i"}},
                {"location": {"$regex": re.escape(loc_part), "$options": "i"}},
            ]
    if filters.get("cuisine"):
        query["cuisine"] = {"$regex": re.escape(filters["cuisine"]), "$options": "i"}
    if filters.get("query"):
        q = filters["query"]
        query["$or"] = query.get("$or", []) + [
            {"caption": {"$regex": re.escape(q), "$options": "i"}},
            {"cuisine": {"$regex": re.escape(q), "$options": "i"}},
            {"venue_name": {"$regex": re.escape(q), "$options": "i"}},
        ]

    posts = await db.posts.find(query, {"_id": 0}).sort("likes_count", -1).limit(limit).to_list(limit)
    items = []
    for c in posts:
        items.append({
            "id": c.get("post_id", ""),
            "name": c.get("caption", "")[:50] or c.get("venue_name", "Dish"),
            "restaurant": c.get("venue_name", ""),
            "location": c.get("city", c.get("location", "")),
            "cuisine": c.get("cuisine", ""),
            "vibe": c.get("vibe", ""),
            "image": c.get("image_url", ""),
            "image_source": "user",
            "rating": 4.5,
            "priceRange": "$$",
            "whyItFits": c.get("caption", ""),
            "description": c.get("caption", ""),
            "user_name": c.get("user_name", ""),
            "user_avatar": c.get("user_avatar", ""),
            "isOpen": True,
        })
    return items


async def _generate_ai_section(mode: str, theme: str, bias: str, location: str, filters: dict, count: int = 6) -> tuple:
    filter_str = ""
    if filters.get("query"):
        filter_str += f"User is searching for: {filters['query']}. Prioritize matching this intent. "
    if filters.get("vibe"):
        filter_str += f"Vibe: {filters['vibe']}. "
    if filters.get("cuisine"):
        filter_str += f"Cuisine: {filters['cuisine']}. "
    if filters.get("diet"):
        filter_str += f"Dietary: {filters['diet']}. "

    mode_map = {"dine-out": "dining at a restaurant", "order-in": "home delivery or takeout", "prepare-it": "cooking at home (recipes)"}
    mode_label = mode_map.get(mode, mode)

    prompt = f"""You are FoodQuest's Surprise Me AI — generating exciting, serendipitous food discoveries.

Mode: {mode_label}
Theme: {theme}
AI bias: {bias}
User location: {location or 'global'}
Filters: {filter_str or 'none — diverse mix'}

Generate exactly {count} fun, diverse recommendations for {mode_label}.
Output ONLY a valid JSON array. No markdown.

Each object:
{{
  "name": "Dish or experience name",
  "restaurant": "Restaurant name or 'Home Kitchen' for prepare-it",
  "location": "Area/city hint",
  "cuisine": "Cuisine type",
  "vibe": "Vibe tag",
  "description": "1-2 appetizing sentences",
  "whyItFits": "Why this is a fun surprise for the user",
  "rating": 4.5,
  "priceRange": "$$",
  "isOpen": true,
  "distance": "nearby",
  "cookTime": "30 min",
  "difficulty": "Easy"
}}"""

    ai_insight = ""
    items = []
    try:
        chat = LlmChat(api_key=EMERGENT_KEY, session_id=f"surprise_{mode}_{os.urandom(3).hex()}", system_message="You are FoodQuest's Surprise Me AI — generating exciting, serendipitous food discoveries. Output ONLY valid JSON arrays with no markdown.")
        chat = chat.with_model("gemini", "gemini-2.5-flash")
        result = await chat.send_message(UserMessage(text=prompt))
        text = str(result).strip()
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()
        parsed = json.loads(text)
        if isinstance(parsed, list):
            for item in parsed:
                item["id"] = f"ai_{mode}_{os.urandom(3).hex()}"
                item["image_source"] = "ai_generated"
                item["image"] = ""
            items = parsed[:count]
        ai_insight = f"AI-curated {mode_label} surprises for {location or 'you'}"
    except Exception as e:
        logger.error(f"Surprise AI generation failed for {mode}: {e}")
        items = [{"id": f"fallback_{mode}", "name": f"Surprise {mode_label.title()}", "restaurant": "", "location": location or "nearby", "cuisine": "Various", "vibe": "Adventurous", "description": f"Let us surprise you with a {mode_label} pick!", "whyItFits": "Something new to try", "rating": 4.5, "priceRange": "$$", "isOpen": True, "image": "", "image_source": "ai_generated"}]
        ai_insight = f"Quick surprise picks for {mode_label}"

    return items, ai_insight


@router.get("")
async def get_surprise_me(
    request: Request,
    location: str = Query(""),
    vibe: str = Query(""),
    cuisine: str = Query(""),
    diet: str = Query(""),
    query: str = Query(""),
):
    db = request.app.state.db
    filters = {"vibe": vibe, "cuisine": cuisine, "diet": diet, "query": query}

    # Run all 3 sections in parallel
    results = await asyncio.gather(*[
        _process_section(db, s["key"], s["theme"], s["bias"], location, filters)
        for s in SECTIONS
    ])

    sections = {}
    for i, s in enumerate(SECTIONS):
        real_cards, ai_cards, insight = results[i]
        # Interleave: real first, then AI
        combined = []
        r_idx, a_idx = 0, 0
        for j in range(len(real_cards) + len(ai_cards)):
            if j % 3 == 2 and a_idx < len(ai_cards):
                combined.append(ai_cards[a_idx])
                a_idx += 1
            elif r_idx < len(real_cards):
                combined.append(real_cards[r_idx])
                r_idx += 1
            elif a_idx < len(ai_cards):
                combined.append(ai_cards[a_idx])
                a_idx += 1

        sections[s["key"]] = {
            "theme": s["theme"],
            "cards": combined,
            "ai_insight": insight,
            "real_count": len(real_cards),
            "ai_count": len(ai_cards),
        }

    return {"sections": sections, "location": location}


async def _process_section(db, mode, theme, bias, location, filters):
    real_cards = await _fetch_real_cards_for_mode(db, mode, location, filters, limit=5)
    ai_needed = max(6, 10 - len(real_cards))
    ai_cards, insight = await _generate_ai_section(mode, theme, bias, location, filters, count=ai_needed)
    return real_cards, ai_cards, insight
