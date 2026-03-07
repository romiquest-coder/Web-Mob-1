from fastapi import APIRouter, Request
from pydantic import BaseModel
from typing import Optional, List
import uuid
import json
import os
import random
import logging
from emergentintegrations.llm.chat import LlmChat, UserMessage
from routes.recommendations import CUISINE_IMAGES, DEFAULT_IMAGES, clean_json_response, get_image
import cache as cache_svc

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/smart")


class SmartSearchRequest(BaseModel):
    query: str
    location: Optional[str] = "your city"


class SurpriseMeRequest(BaseModel):
    location: Optional[str] = "your city"
    preferences: Optional[dict] = None


@router.post("/search")
async def smart_search(req: SmartSearchRequest, request: Request):
    """
    AI-powered natural language search that returns multiple recommendations
    per category for a rich results grid.
    """
    query = req.query.strip()
    location = req.location or "your city"

    # Check cache
    ck = cache_svc.cache_key("smart_search", location, {"q": query[:100]})
    cached = cache_svc.get("smart_search", ck)
    if cached:
        return cached

    session_id = str(uuid.uuid4())
    system_prompt = """You are FoodQuest AI, a smart food assistant. You understand natural language food requests and provide personalized recommendations.

Return ONLY valid JSON with no markdown fences or extra text.

Format:
{
  "understood_as": "brief explanation of how you interpreted the query",
  "mood": "the vibe/mood detected",
  "results": [
    {
      "name": "Dish or restaurant name",
      "venue_name": "Restaurant name",
      "description": "Brief enticing description (1-2 sentences)",
      "cuisine": "Cuisine type",
      "price": "$" or "$$" or "$$$" or "$$$$",
      "rating": 4.0-5.0 (float),
      "distance_km": 0.5 (numeric, in km),
      "suburb": "Suburb/area name",
      "why_this": "1-sentence reason why this matches",
      "tags": ["tag1", "tag2", "tag3"],
      "open_now": true or false,
      "category": "dine_out" or "order_in" or "cook_at_home",
      "prep_time": "20 mins" (only for cook_at_home),
      "difficulty": "Easy" or "Medium" or "Hard" (only for cook_at_home)
    }
  ],
  "top_pick_index": 0,
  "follow_up_questions": ["question 1", "question 2"]
}

IMPORTANT: Return exactly 8-12 results in the "results" array, mixing across categories.
At least 4 should be "dine_out", 2-3 "order_in", and 2-3 "cook_at_home".
Be creative, personalized, and locally relevant. Vary cuisines and price ranges."""

    prompt = f"""User query: "{query}"
Location: {location}

Provide 8-12 high-quality, diverse recommendations. Mix dine-out restaurants, delivery options, and home cooking ideas.
Ensure variety in cuisine types and price ranges. Make results feel locally relevant to {location}."""

    try:
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        chat = LlmChat(api_key=api_key, session_id=session_id, system_message=system_prompt).with_model("openai", "gpt-5.2")
        response_text = await chat.send_message(UserMessage(text=prompt))
        data = json.loads(clean_json_response(response_text))

        # Add images + ids to each result
        results = data.get("results", [])
        for i, rec in enumerate(results):
            rec["image"] = get_image(cuisine=rec.get("cuisine"), dish_name=rec.get("name"))
            rec["id"] = f"search_{uuid.uuid4().hex[:8]}"

        data["results"] = results
        cache_svc.set("smart_search", ck, data)
        return data

    except Exception as e:
        logger.error(f"Smart search error: {e}")
        return {
            "understood_as": f"Looking for: {query}",
            "mood": "casual",
            "results": [],
            "top_pick_index": 0,
            "follow_up_questions": ["What cuisine are you in the mood for?", "Are you dining alone or with others?"],
            "error": "Could not process request"
        }


@router.post("/surprise-me")
async def surprise_me(req: SurpriseMeRequest, request: Request):
    """
    AI-powered "Surprise Me" that returns a curated mix of recommendations
    across all categories - restaurant + delivery + recipe in one smart suggestion.
    """
    location = req.location or "your city"
    preferences = req.preferences or {}

    # Check cache with some randomization factor
    random_seed = random.randint(1, 5)  # 5 variations
    ck = cache_svc.cache_key("surprise_me", location, {"seed": random_seed})
    cached = cache_svc.get("surprise_me", ck)
    if cached:
        return cached

    session_id = str(uuid.uuid4())
    
    # Get time context
    from datetime import datetime, timezone
    now = datetime.now(timezone.utc)
    hour = now.hour
    if 5 <= hour < 11:
        time_context = "morning/breakfast time"
    elif 11 <= hour < 15:
        time_context = "lunch time"
    elif 15 <= hour < 18:
        time_context = "afternoon snack time"
    elif 18 <= hour < 22:
        time_context = "dinner time"
    else:
        time_context = "late night"

    system_prompt = """You are FoodQuest AI creating a "Surprise Me" experience. The user wants you to decide for them with a smart mix of options.

Return ONLY valid JSON with no markdown fences.

Format:
{
  "theme": "A creative theme/title for this surprise (e.g., 'Comfort Food Evening', 'Asian Adventure', 'Quick & Healthy')",
  "theme_emoji": "Single emoji representing the theme",
  "intro": "A friendly 1-2 sentence intro about why you picked this combination",
  "mix": {
    "dine_out": {
      "name": "Dish name",
      "venue_name": "Restaurant name",
      "venue_type": "Fine dining/Casual/Cafe/etc",
      "description": "Enticing description",
      "cuisine": "Cuisine type",
      "price": "$$",
      "rating": 4.5,
      "distance": "1.2 km",
      "why_this": "Why this is perfect for you",
      "best_for": "Date night/Friends/Solo/Family",
      "tags": ["tag1", "tag2"]
    },
    "order_in": {
      "name": "Dish name",
      "venue_name": "Restaurant name",
      "description": "Enticing description",
      "cuisine": "Cuisine type",
      "price": "$$",
      "rating": 4.3,
      "delivery_time": "25-35 mins",
      "why_this": "Why order this",
      "tags": ["tag1"]
    },
    "cook_at_home": {
      "name": "Recipe name",
      "description": "What makes this recipe special",
      "cuisine": "Cuisine type",
      "prep_time": "20 mins",
      "cook_time": "30 mins",
      "difficulty": "Easy",
      "servings": 2,
      "why_this": "Why cook this tonight",
      "key_ingredients": ["ingredient1", "ingredient2", "ingredient3"],
      "tags": ["healthy", "quick"]
    }
  },
  "ai_pick": "dine_out" or "order_in" or "cook_at_home",
  "ai_pick_reason": "Why this is the AI's top choice for right now"
}

Be creative, varied, and make combinations that make sense together (e.g., all Italian, or all comfort food, or a mix that tells a story)."""

    user_prefs = ""
    if preferences:
        if preferences.get("cuisines"):
            user_prefs += f"Favorite cuisines: {', '.join(preferences['cuisines'][:3])}. "
        if preferences.get("dietary"):
            user_prefs += f"Dietary: {preferences['dietary']}. "

    prompt = f"""Create a "Surprise Me" recommendation for someone in {location}.
Current time: {time_context}
{user_prefs if user_prefs else "No specific preferences - surprise them!"}

Create a cohesive, delightful mix of options. Make it feel like a thoughtful friend is planning their food for them.
Be specific with restaurant/dish names appropriate for {location}."""

    try:
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        chat = LlmChat(api_key=api_key, session_id=session_id, system_message=system_prompt).with_model("openai", "gpt-5.2")
        response_text = await chat.send_message(UserMessage(text=prompt))
        data = json.loads(clean_json_response(response_text))

        # Add images
        for cat_key in ["dine_out", "order_in", "cook_at_home"]:
            rec = data.get("mix", {}).get(cat_key)
            if rec:
                rec["image"] = get_image(cuisine=rec.get("cuisine"))
                rec["id"] = f"surprise_{cat_key}_{uuid.uuid4().hex[:6]}"

        cache_svc.set("surprise_me", ck, data)  # Uses predefined TTL from cache.py
        return data

    except Exception as e:
        logger.error(f"Surprise me error: {e}")
        # Fallback response
        return {
            "theme": "Chef's Choice",
            "theme_emoji": "🎲",
            "intro": "Let me pick something delicious for you!",
            "mix": {
                "dine_out": {
                    "name": "Signature Pasta",
                    "venue_name": "Local Italian Bistro",
                    "description": "Fresh handmade pasta with seasonal ingredients",
                    "cuisine": "Italian",
                    "price": "$$",
                    "rating": 4.5,
                    "distance": "1.5 km",
                    "why_this": "Perfect for a relaxed evening",
                    "image": get_image(cuisine="Italian"),
                    "id": f"fallback_dine_{uuid.uuid4().hex[:6]}"
                },
                "order_in": {
                    "name": "Pad Thai",
                    "venue_name": "Thai Street Kitchen",
                    "description": "Classic stir-fried noodles with your choice of protein",
                    "cuisine": "Thai",
                    "price": "$",
                    "rating": 4.3,
                    "delivery_time": "30 mins",
                    "why_this": "Quick, satisfying, and always delicious",
                    "image": get_image(cuisine="Thai"),
                    "id": f"fallback_order_{uuid.uuid4().hex[:6]}"
                },
                "cook_at_home": {
                    "name": "15-Minute Garlic Butter Shrimp",
                    "description": "Restaurant-quality shrimp you can make in minutes",
                    "cuisine": "Mediterranean",
                    "prep_time": "5 mins",
                    "cook_time": "10 mins",
                    "difficulty": "Easy",
                    "servings": 2,
                    "why_this": "Impressive yet effortless",
                    "key_ingredients": ["Shrimp", "Garlic", "Butter", "Lemon"],
                    "image": get_image(cuisine="Seafood"),
                    "id": f"fallback_cook_{uuid.uuid4().hex[:6]}"
                }
            },
            "ai_pick": "order_in",
            "ai_pick_reason": "Sometimes you just want something delicious without the effort!"
        }
