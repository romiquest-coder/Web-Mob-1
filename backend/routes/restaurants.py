from fastapi import APIRouter, Request
from pydantic import BaseModel
from typing import Optional
import uuid
import json
import os
import random
import logging
from emergentintegrations.llm.chat import LlmChat, UserMessage
from routes.recommendations import CUISINE_IMAGES, DEFAULT_IMAGES, clean_json_response, get_image
import cache as cache_svc

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/restaurants")

DIETARY_ICONS = {"Vegetarian": "🌱", "Vegan": "🥦", "Gluten-Free": "🌾", "Halal": "☪️", "Spicy": "🌶️"}


class RestaurantDetailRequest(BaseModel):
    name: str
    cuisine: Optional[str] = ""
    location: Optional[str] = ""
    rating: Optional[float] = 4.5
    priceRange: Optional[str] = "$$"
    description: Optional[str] = ""


@router.post("/ai-detail")
async def get_restaurant_ai_detail(req: RestaurantDetailRequest, request: Request):
    """AI-powered restaurant detail: menu, review summary, similar restaurants."""
    cache_key = cache_svc.cache_key("restaurant_detail", req.name + req.location)
    cached = cache_svc.get("restaurant_detail", cache_key)
    if cached:
        logger.info(f"Cache HIT: restaurant_detail:{req.name}")
        return cached

    session_id = str(uuid.uuid4())
    system_prompt = (
        "You are a restaurant intelligence AI. "
        "Return ONLY valid JSON, no markdown fences, no extra text. "
        'Format: {"menu_items": [...8 items...], "review_summary": string, '
        '"chef_special": {...}, "ambiance": [string], "best_for": [string], '
        '"similar_restaurants": [...3 items...], "popular_time": string} '
        "menu_item: {name, description (1 sentence), price (number, local currency approx), "
        "category (Starters|Mains|Desserts|Drinks|Chef Special), dietary: [string], popular: bool} "
        "similar_restaurant: {name, cuisine, priceRange, why_similar (short phrase), distance (e.g. '0.5 km')}"
    )

    prompt = (
        f"Generate detailed info for: {req.name}\n"
        f"Cuisine: {req.cuisine or 'International'} | Location: {req.location or 'City Centre'} | "
        f"Rating: {req.rating} | Price: {req.priceRange}\n"
        f"Description: {req.description or 'A popular local restaurant'}\n\n"
        "Create:\n"
        "- 8 realistic menu items (mix of starters/mains/desserts/drinks), with prices in local currency\n"
        "- 1 chef's special dish\n"
        "- A 2-sentence AI review summary based on the rating and cuisine\n"
        "- 3-4 ambiance tags (e.g. 'Date Night', 'Casual', 'Family Friendly')\n"
        "- 3-4 'best for' tags (e.g. 'Lunch', 'Special Occasion')\n"
        "- 3 similar restaurants nearby\n"
        "- Popular time description (e.g. 'Busiest Friday evenings after 7pm')"
    )

    api_key = os.environ.get("EMERGENT_LLM_KEY")
    chat = LlmChat(api_key=api_key, session_id=session_id, system_message=system_prompt).with_model("openai", "gpt-5.2")
    response_text = await chat.send_message(UserMessage(text=prompt))
    cleaned = clean_json_response(response_text)
    data = json.loads(cleaned)

    # Assign images to similar restaurants
    for r in data.get("similar_restaurants", []):
        r["image"] = get_image(cuisine=r.get("cuisine"))

    cache_svc.set("restaurant_detail", cache_key, data)
    return data
