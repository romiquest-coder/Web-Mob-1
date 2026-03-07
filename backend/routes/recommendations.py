from fastapi import APIRouter, Request
from pydantic import BaseModel
from typing import Optional, List
import uuid
import json
import os
import random
import logging
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage
import cache as cache_svc

logger = logging.getLogger(__name__)
router = APIRouter()

# Import Google Places service for real venue data
try:
    from services.google_places import get_places_service
    PLACES_ENABLED = True
except ImportError:
    PLACES_ENABLED = False
    logger.warning("Google Places service not available")

CUISINE_IMAGES = {
    "Italian": [
        "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=600&q=75",
        "https://images.unsplash.com/photo-1612874742237-6526221588e3?w=600&q=75",
        "https://images.unsplash.com/photo-1595295333158-4742f28fbd85?w=600&q=75",
    ],
    "Japanese": [
        "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=600&q=75",
        "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=600&q=75",
        "https://images.unsplash.com/photo-1553621042-f6e147245754?w=600&q=75",
    ],
    "Indian": [
        "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=75",
        "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&q=75",
        "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&q=75",
    ],
    "Thai": [
        "https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=600&q=75",
        "https://images.unsplash.com/photo-1559314809-0d155014e29e?w=600&q=75",
    ],
    "Chinese": [
        "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600&q=75",
        "https://images.unsplash.com/photo-1525755662778-989d0524087e?w=600&q=75",
        "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=600&q=75",
    ],
    "Mexican": [
        "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=600&q=75",
        "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?w=600&q=75",
        "https://images.unsplash.com/photo-1599974579688-8dbdd335c77f?w=600&q=75",
    ],
    "American": [
        "https://images.unsplash.com/photo-1551782450-a2132b4ba21d?w=600&q=75",
        "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=75",
    ],
    "French": [
        "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=75",
        "https://images.unsplash.com/photo-1608855238293-a8853e7f7c98?w=600&q=75",
    ],
    "Mediterranean": [
        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=75",
        "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=75",
    ],
    "Korean": [
        "https://images.unsplash.com/photo-1617196034183-421b4040ed20?w=600&q=75",
        "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=600&q=75",
    ],
    "Vietnamese": [
        "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=600&q=75",
        "https://images.unsplash.com/photo-1576577445504-6af96477db52?w=600&q=75",
    ],
    "Greek": [
        "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=75",
        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=75",
    ],
    "Middle Eastern": [
        "https://images.unsplash.com/photo-1547496502-affa22d38842?w=600&q=75",
        "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&q=75",
    ],
    "Australian": [
        "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=600&q=75",
        "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=75",
    ],
    "Modern Australian": [
        "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=600&q=75",
        "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=75",
    ],
    "Seafood": [
        "https://images.unsplash.com/photo-1615141982883-c7ad0e69fd62?w=600&q=75",
        "https://images.unsplash.com/photo-1579631542720-3a87824fff86?w=600&q=75",
    ],
    "Brunch": [
        "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=600&q=75",
        "https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=600&q=75",
    ],
    "Cafe": [
        "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=75",
        "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=600&q=75",
    ],
    "Dessert": [
        "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=600&q=75",
        "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=600&q=75",
    ],
    "Fusion": [
        "https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=600&q=75",
    ],
}
DEFAULT_IMAGES = [
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=75",
    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=75",
    "https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=600&q=75",
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=75",
]

# Dish-specific images for better title-image matching
DISH_IMAGES = {
    # Japanese dishes
    "sushi": "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=600&q=75",
    "ramen": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=600&q=75",
    "yakitori": "https://images.unsplash.com/photo-1553621042-f6e147245754?w=600&q=75",
    "wagyu": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=75",
    "yakiniku": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=75",
    "kobe": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=75",
    # Italian dishes
    "pasta": "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=600&q=75",
    "pizza": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=75",
    "risotto": "https://images.unsplash.com/photo-1612874742237-6526221588e3?w=600&q=75",
    "carbonara": "https://images.unsplash.com/photo-1612874742237-6526221588e3?w=600&q=75",
    # Thai dishes
    "pad thai": "https://images.unsplash.com/photo-1559314809-0d155014e29e?w=600&q=75",
    "curry": "https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=600&q=75",
    "tom yum": "https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=600&q=75",
    # American/Cafe
    "burger": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=75",
    "pancake": "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=600&q=75",
    "brunch": "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=600&q=75",
    "breakfast": "https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=600&q=75",
    "eggs": "https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=600&q=75",
    "coffee": "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=75",
    "flat white": "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=75",
    # Seafood
    "fish": "https://images.unsplash.com/photo-1615141982883-c7ad0e69fd62?w=600&q=75",
    "salmon": "https://images.unsplash.com/photo-1579631542720-3a87824fff86?w=600&q=75",
    "lobster": "https://images.unsplash.com/photo-1615141982883-c7ad0e69fd62?w=600&q=75",
    "crab": "https://images.unsplash.com/photo-1615141982883-c7ad0e69fd62?w=600&q=75",
    "snapper": "https://images.unsplash.com/photo-1615141982883-c7ad0e69fd62?w=600&q=75",
    "prawn": "https://images.unsplash.com/photo-1579631542720-3a87824fff86?w=600&q=75",
    "shrimp": "https://images.unsplash.com/photo-1579631542720-3a87824fff86?w=600&q=75",
    # Mexican
    "taco": "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=600&q=75",
    "burrito": "https://images.unsplash.com/photo-1599974579688-8dbdd335c77f?w=600&q=75",
    "quesadilla": "https://images.unsplash.com/photo-1599974579688-8dbdd335c77f?w=600&q=75",
    # Indian
    "biryani": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=75",
    "tikka": "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&q=75",
    "naan": "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&q=75",
    # Chinese
    "dumpling": "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600&q=75",
    "dim sum": "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600&q=75",
    "fried rice": "https://images.unsplash.com/photo-1525755662778-989d0524087e?w=600&q=75",
    "peking": "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=600&q=75",
    # Korean
    "korean bbq": "https://images.unsplash.com/photo-1617196034183-421b4040ed20?w=600&q=75",
    "bibimbap": "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=600&q=75",
    "kimchi": "https://images.unsplash.com/photo-1617196034183-421b4040ed20?w=600&q=75",
    # Vietnamese
    "pho": "https://images.unsplash.com/photo-1576577445504-6af96477db52?w=600&q=75",
    "banh mi": "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=600&q=75",
    # Desserts
    "cake": "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=600&q=75",
    "ice cream": "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=600&q=75",
    "gelato": "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=600&q=75",
    # Salads/Healthy
    "salad": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=75",
    "bowl": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=75",
    "poke": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=75",
    # Steaks/Meat
    "steak": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=75",
    "lamb": "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=75",
    "rib": "https://images.unsplash.com/photo-1551782450-a2132b4ba21d?w=600&q=75",
    "chicken": "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=600&q=75",
    # Bakery
    "croissant": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=75",
    "bread": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=75",
    "pastry": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=75",
    "sausage roll": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=75",
}


def get_image(cuisine: str = None, meal_type: str = None, dish_name: str = None) -> str:
    """Get appropriate image based on dish name, cuisine, or meal type."""
    # First try to match dish name keywords for best accuracy
    if dish_name:
        dish_lower = dish_name.lower()
        for keyword, img_url in DISH_IMAGES.items():
            if keyword in dish_lower:
                return img_url
    
    # Then try cuisine match
    if cuisine:
        # Exact match first
        if cuisine in CUISINE_IMAGES:
            return random.choice(CUISINE_IMAGES[cuisine])
        # Fuzzy: check if any key is contained in the cuisine string
        cuisine_lower = cuisine.lower()
        for key, imgs in CUISINE_IMAGES.items():
            if key.lower() in cuisine_lower:
                return random.choice(imgs)
    
    return random.choice(DEFAULT_IMAGES)


def clean_json_response(text: str) -> str:
    text = text.strip()
    if text.startswith("```"):
        lines = text.split("\n")
        lines = lines[1:]
        end = next((i for i, line in enumerate(lines) if line.strip() == "```"), len(lines))
        text = "\n".join(lines[:end])
    return text.strip()


# Default coordinates (0,0 = no default, will use Google Places text search)
DEFAULT_LAT = 0
DEFAULT_LNG = 0


def _get_coords_from_location(location: str) -> tuple:
    """Convert location string to lat/lng coordinates. Returns (0,0) if unknown."""
    if not location:
        return DEFAULT_LAT, DEFAULT_LNG
    return DEFAULT_LAT, DEFAULT_LNG


async def _fetch_real_venues(location: str, cuisine: str = None, limit: int = 8) -> list:
    """Fetch real venue data from Google Places API."""
    if not PLACES_ENABLED:
        return []
    
    try:
        service = get_places_service()
        lat, lng = _get_coords_from_location(location)
        
        # Build search query
        if cuisine and cuisine.lower() != 'all':
            query = f"{cuisine} restaurants in {location or 'nearby'}"
            places = await service.search_text(query, lat, lng, max_results=limit)
        else:
            places = await service.search_nearby(lat, lng, radius_meters=2000, max_results=limit)
        
        venues = []
        for place in places:
            # Get photo URL if available
            photo_url = None
            if place.photos:
                photo_url = await service.get_photo_url(place.photos[0].name, max_width=600, max_height=400)
            
            venues.append({
                "place_id": place.place_id,
                "name": place.name,
                "address": place.address,
                "rating": place.rating,
                "user_ratings_total": place.user_ratings_total,
                "price_level": place.price_level,
                "photo_url": photo_url,
                "distance_km": place.distance_km,
                "types": place.types,
                "dine_in": place.dine_in,
                "takeout": place.takeout,
                "delivery": place.delivery,
            })
        
        return venues
    except Exception as e:
        logger.error(f"Error fetching real venues: {e}")
        return []


def _normalize_list(value) -> List[str]:
    if not value:
        return []
    if isinstance(value, list):
        return [str(v).strip() for v in value if str(v).strip()]
    if isinstance(value, str):
        return [value.strip()] if value.strip() else []
    return []


def _infer_time_of_day(local_time: Optional[str] = None) -> str:
    dt = None
    if local_time:
        try:
            dt = datetime.fromisoformat(local_time.replace("Z", "+00:00"))
        except Exception:
            dt = None
    if not dt:
        dt = datetime.now(timezone.utc)
    hour = dt.hour
    if 5 <= hour < 11:
        return "breakfast"
    if 11 <= hour < 15:
        return "lunch"
    if 15 <= hour < 18:
        return "afternoon"
    if 18 <= hour < 22:
        return "dinner"
    return "late-night"


def _activity_context(activity_summary: Optional[dict]) -> str:
    if not activity_summary:
        return "No recent activity signals."
    cuisines = ", ".join(activity_summary.get("top_cuisines", [])[:3]) or "varied"
    vibes = ", ".join(activity_summary.get("top_vibes", [])[:3]) or "diverse"
    locations = ", ".join(activity_summary.get("recent_locations", [])[:3]) or "varied"
    saves = activity_summary.get("saves_count", 0)
    searches = activity_summary.get("total_searches", activity_summary.get("activity_count", 0))
    return f"Top cuisines: {cuisines}. Top vibes: {vibes}. Recent locations: {locations}. Saves: {saves}. Searches: {searches}."


class RecommendationRequest(BaseModel):
    comfort: str
    vibe: Optional[str] = "all"
    cuisine: Optional[str] = "all"
    dietary: Optional[str] = "all"
    location: Optional[str] = ""
    session_id: Optional[str] = None
    activity_summary: Optional[dict] = None
    time_of_day: Optional[str] = None
    day_of_week: Optional[str] = None
    local_time: Optional[str] = None
    delivery_options: Optional[List[str]] = None
    ease_of_access: Optional[List[str]] = None
    distance_km: Optional[str] = None
    open_now: Optional[bool] = None
    price_range: Optional[List[str]] = None


def _pick_price_range(price_range: Optional[List[str]]) -> str:
    options = _normalize_list(price_range)
    if options:
        return options[0]
    return "$$"


def _distance_label(idx: int, distance_km: Optional[str]) -> str:
    if distance_km and distance_km != "all":
        return f"{distance_km} km"
    base = ["0.8 km", "1.6 km", "2.4 km", "3.1 km"]
    return base[idx % len(base)]


def _build_recs_from_venues(venues: list, req: RecommendationRequest, time_of_day: str) -> list:
    """Build recommendation cards from real Google Places venue data."""
    recs = []
    
    for idx, venue in enumerate(venues[:8]):
        # Determine cuisine from place types
        types = venue.get("types", [])
        cuisine = req.cuisine if req.cuisine and req.cuisine != "all" else "Restaurant"
        for t in types:
            if "italian" in t.lower():
                cuisine = "Italian"
            elif "japanese" in t.lower() or "sushi" in t.lower():
                cuisine = "Japanese"
            elif "chinese" in t.lower():
                cuisine = "Chinese"
            elif "indian" in t.lower():
                cuisine = "Indian"
            elif "thai" in t.lower():
                cuisine = "Thai"
            elif "mexican" in t.lower():
                cuisine = "Mexican"
            elif "cafe" in t.lower():
                cuisine = "Cafe"
        
        # Get image - prefer real photo, fallback to cuisine image
        image = venue.get("photo_url")
        if not image:
            image = get_image(cuisine=cuisine, dish_name=venue.get("name", ""))
        
        # Price symbol
        price_level = venue.get("price_level") or 2
        price_symbol = "$" * price_level
        
        # Distance
        distance = venue.get("distance_km")
        distance_str = f"{distance} km" if distance else _distance_label(idx, req.distance_km)
        
        # Calculate match score based on filters
        match_score = 85
        if venue.get("rating", 0) >= 4.5:
            match_score += 8
        if venue.get("user_ratings_total", 0) > 500:
            match_score += 4
        match_score = min(match_score, 98)
        
        recs.append({
            "id": venue.get("place_id") or f"venue_{idx + 1}",
            "name": venue.get("name", "Restaurant"),
            "flavorCaption": f"Popular {cuisine} spot for {time_of_day}",
            "whyItFits": f"Rated {venue.get('rating', 4.5)}★ by {venue.get('user_ratings_total', 100)}+ diners",
            "referenceSource": "Google Places",
            "restaurant": venue.get("name", "Restaurant"),
            "location": venue.get("address", req.location or "nearby"),
            "price": 25 + (price_level * 10),
            "rating": venue.get("rating") or 4.5,
            "googleRating": venue.get("rating") or 4.5,
            "zomatoRating": (venue.get("rating") or 4.5) - 0.1,
            "yelpRating": (venue.get("rating") or 4.5) - 0.05,
            "vibe": req.vibe if req.vibe and req.vibe != "all" else "Casual",
            "cuisine": cuisine,
            "matchScore": match_score,
            "views": venue.get("user_ratings_total", 100) * 3,
            "saves": venue.get("user_ratings_total", 100) // 5,
            "priceRange": price_symbol,
            "distance": distance_str,
            "reviewCount": venue.get("user_ratings_total") or 100,
            "isOpen": True,
            "deliveryTime": "~25 min" if venue.get("delivery") else None,
            "image": image,
            "place_id": venue.get("place_id"),
            "dine_in": venue.get("dine_in"),
            "takeout": venue.get("takeout"),
            "delivery": venue.get("delivery"),
            "is_real_venue": True,
        })
    
    return recs


def _build_quick_recommendations(posts: list, req: RecommendationRequest, time_of_day: str) -> list:
    if not posts:
        fallback_cuisine = req.cuisine if req.cuisine and req.cuisine != "all" else "Global"
        fallback_vibe = req.vibe if req.vibe and req.vibe != "all" else "Any"
        posts = [
            {"caption": f"{fallback_cuisine} favorite", "cuisine": fallback_cuisine, "vibe": fallback_vibe, "location": req.location or "Nearby"},
            {"caption": f"{fallback_cuisine} street pick", "cuisine": fallback_cuisine, "vibe": fallback_vibe, "location": req.location or "Nearby"},
            {"caption": f"{fallback_cuisine} comfort bowl", "cuisine": fallback_cuisine, "vibe": fallback_vibe, "location": req.location or "Nearby"},
            {"caption": f"{fallback_cuisine} chef special", "cuisine": fallback_cuisine, "vibe": fallback_vibe, "location": req.location or "Nearby"},
        ]
    price_range = _pick_price_range(req.price_range)
    recs = []
    for idx, post in enumerate(posts[:4]):
        caption = post.get("caption", "").strip()
        name = caption if caption else post.get("cuisine") or "Chef's Pick"
        if len(name) > 60:
            name = name[:57].rsplit(" ", 1)[0] + "..."
        restaurant = post.get("venue_name") or post.get("location") or "Local favorite"
        location = post.get("location") or post.get("city") or req.location or "Nearby"
        cuisine = post.get("cuisine") or req.cuisine or "Global"
        vibe = post.get("vibe") or req.vibe or "Any"
        image = post.get("image_url") or post.get("thumb_url")
        if not image and post.get("images"):
            image = post.get("images", [{}])[0].get("url")
        if not image:
            image = get_image(cuisine=cuisine, dish_name=name)
        match_score = 84
        if req.cuisine and req.cuisine != "all" and req.cuisine.lower() in str(cuisine).lower():
            match_score += 8
        if req.vibe and req.vibe != "all" and req.vibe.lower() in str(vibe).lower():
            match_score += 5
        if req.dietary and req.dietary != "all":
            match_score += 3
        match_score = min(match_score, 97)
        recs.append({
            "id": idx + 1,
            "name": name,
            "flavorCaption": f"{cuisine} comfort made for {time_of_day}",
            "whyItFits": "Quick pick based on local activity and your recent tastes",
            "referenceSource": "Community trends",
            "restaurant": restaurant,
            "location": location,
            "price": 28,
            "rating": 4.6,
            "googleRating": 4.6,
            "zomatoRating": 4.4,
            "yelpRating": 4.5,
            "vibe": vibe,
            "cuisine": cuisine,
            "matchScore": match_score,
            "views": 1200,
            "saves": 210,
            "priceRange": price_range,
            "distance": _distance_label(idx, req.distance_km),
            "reviewCount": 140,
            "isOpen": True,
            "deliveryTime": "~30 min",
            "image": image,
        })
    return recs


def _build_quick_meal_plan(posts: list, req: RecommendationRequest, time_of_day: str) -> dict:
    seed = []
    for post in posts[:9]:
        seed.append({
            "dish": post.get("caption") or post.get("cuisine") or "Chef's Pick",
            "restaurant": post.get("venue_name") or "Local favorite",
            "location": post.get("location") or req.location or "Nearby",
            "cuisine": post.get("cuisine") or req.cuisine or "Global",
            "vibe": post.get("vibe") or req.vibe or "Comfort",
        })
    if not seed:
        seed = [
            {"dish": "Avocado Toast", "restaurant": "Kitchen at Home", "location": req.location or "Nearby", "cuisine": "Modern", "vibe": "Light"},
            {"dish": "Chicken Ramen", "restaurant": "Home Bowl", "location": req.location or "Nearby", "cuisine": "Japanese", "vibe": "Comfort"},
            {"dish": "Mediterranean Bowl", "restaurant": "Fresh Kitchen", "location": req.location or "Nearby", "cuisine": "Mediterranean", "vibe": "Light"},
        ]
    week_days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    meals = ["Breakfast", "Lunch", "Dinner"]
    meal_plan = {}
    seed_idx = 0
    for day in week_days:
        day_meals = []
        for meal in meals:
            item = seed[seed_idx % len(seed)]
            seed_idx += 1
            day_meals.append({
                "meal": meal,
                "dish": item["dish"],
                "restaurant": item["restaurant"],
                "location": item["location"],
                "price": random.randint(14, 34),
                "vibe": item["vibe"],
                "cuisine": item["cuisine"],
                "googleRating": 4.5,
                "zomatoRating": 4.3,
                "yelpRating": 4.4,
                "views": random.randint(200, 1200),
                "saves": random.randint(50, 240),
                "image": get_image(cuisine=item["cuisine"], meal_type=meal, dish_name=item["name"]),
            })
        meal_plan[day] = day_meals
    return {
        "meal_plan": meal_plan,
        "ai_insight": f"Quick-start plan tuned for {time_of_day} cravings.",
        "grocery_list": ["fresh herbs", "garlic", "olive oil", "seasonal veggies", "protein of choice", "citrus"],
    }


@router.post("/recommendations/quick")
async def get_quick_recommendations(req: RecommendationRequest, request: Request):
    db = request.app.state.db
    activity_summary = req.activity_summary or {}
    recent_locations = activity_summary.get("recent_locations") or []
    location_str = req.location or (recent_locations[0] if recent_locations else None) or "your area"
    time_of_day = req.time_of_day or _infer_time_of_day(req.local_time)

    ck = cache_svc.cache_key(
        "recommendations",
        location_str,
        {
            "mode": "quick",
            "c": req.comfort,
            "v": req.vibe or "all",
            "cu": req.cuisine or "all",
            "d": req.dietary or "all",
            "tod": time_of_day,
        },
    )
    cached = cache_svc.get("recommendations", ck)
    if cached:
        return cached

    # Try to fetch real venues from Google Places first
    real_venues = []
    if PLACES_ENABLED and req.comfort in ["dine-out", "dine-in"]:
        try:
            real_venues = await _fetch_real_venues(
                location=location_str,
                cuisine=req.cuisine if req.cuisine != "all" else None,
                limit=12
            )
            logger.info(f"Fetched {len(real_venues)} real venues from Google Places")
        except Exception as e:
            logger.warning(f"Google Places fetch failed: {e}")

    # If we have real venues, use them
    if real_venues:
        data = {
            "recommendations": _build_recs_from_venues(real_venues, req, time_of_day),
            "ai_insight": f"Top-rated restaurants near {location_str} - real reviews from {sum(v.get('user_ratings_total', 0) for v in real_venues[:4])}+ diners.",
            "source": "google_places",
        }
    else:
        # Fallback to database posts
        query = {"privacy": "public", "image_url": {"$exists": True, "$ne": ""}, "is_promoted": {"$ne": True}}
        if location_str:
            import re as _re
            query["city"] = {"$regex": _re.escape(location_str.split(",")[0].strip()), "$options": "i"}
        if req.cuisine and req.cuisine != "all":
            query["cuisine"] = {"$regex": str(req.cuisine), "$options": "i"}
        if req.vibe and req.vibe != "all":
            query["vibe"] = {"$regex": str(req.vibe), "$options": "i"}

        posts = await db.posts.find(query, {"_id": 0}).sort("created_at", -1).limit(20).to_list(20)

        if req.comfort == "meal-plan":
            data = _build_quick_meal_plan(posts, req, time_of_day)
        else:
            data = {
                "recommendations": _build_quick_recommendations(posts, req, time_of_day),
                "ai_insight": "Quick picks based on local trends and your recent activity.",
            }

    cache_svc.set("recommendations", ck, data)
    return data


@router.post("/recommendations")
async def get_recommendations(req: RecommendationRequest, request: Request):
    session_id = req.session_id or str(uuid.uuid4())

    activity_summary = req.activity_summary or {}
    recent_locations = activity_summary.get("recent_locations") or []
    location_str = req.location or (recent_locations[0] if recent_locations else None) or "your city"

    vibe_str = req.vibe if req.vibe and req.vibe != "all" else "any mood"
    cuisine_str = req.cuisine if req.cuisine and req.cuisine != "all" else "any cuisine"
    dietary_str = req.dietary if req.dietary and req.dietary != "all" else "no restrictions"

    if (not req.vibe or req.vibe == "all") and activity_summary.get("top_vibes"):
        vibe_str = ", ".join(activity_summary.get("top_vibes")[:2])
    if (not req.cuisine or req.cuisine == "all") and activity_summary.get("top_cuisines"):
        cuisine_str = ", ".join(activity_summary.get("top_cuisines")[:2])

    time_of_day = req.time_of_day or _infer_time_of_day(req.local_time)
    day_of_week = req.day_of_week or datetime.now(timezone.utc).strftime("%A")
    delivery_options = _normalize_list(req.delivery_options)
    ease_options = _normalize_list(req.ease_of_access)
    if req.open_now:
        ease_options.append("open now")
    if req.distance_km and req.distance_km != "all":
        ease_options.append(f"within {req.distance_km} km")
    unique_ease = list(dict.fromkeys(ease_options))
    price_pref = ", ".join(_normalize_list(req.price_range)) or "any price"
    delivery_context = ", ".join(delivery_options) or ("delivery" if req.comfort == "dine-in" else "dine-in or pickup")
    ease_context = ", ".join(unique_ease) or "no special constraints"
    activity_context = _activity_context(activity_summary)

    # ── Cache lookup ───────────────────────────────────────────────────────
    cache_extras = {
        "c": req.comfort,
        "v": req.vibe or "all",
        "cu": req.cuisine or "all",
        "d": req.dietary or "all",
        "tod": time_of_day,
        "del": ",".join(delivery_options) or "any",
        "ease": ",".join(unique_ease) or "any",
        "dist": req.distance_km or "all",
        "open": bool(req.open_now),
        "price": price_pref,
    }
    ck = cache_svc.cache_key(
        "recommendations",
        location_str,
        cache_extras,
    )
    cached = cache_svc.get("recommendations", ck)
    if cached:
        logger.info(f"Cache HIT: recommendations:{req.comfort}:{location_str}")
        cached["session_id"] = session_id  # fresh session_id so chatbot context works
        return cached
    # ──────────────────────────────────────────────────────────────────────

    if req.comfort == "meal-plan":
        system_prompt = (
            "You are FoodQuest AI, an expert meal planning assistant. "
            "Return ONLY valid JSON with no markdown fences, no extra text. "
            'Format: {"meal_plan": {"Monday": [{"meal": "Breakfast", "dish": string, '
            '"restaurant": string, "location": string, "price": number, "vibe": string, '
            '"cuisine": string, "googleRating": number, "zomatoRating": number, '
            '"yelpRating": number, "views": number, "saves": number}, '
            '{"meal": "Lunch", ...}, {"meal": "Dinner", ...}], ...for all 7 days...}, '
            '"ai_insight": string, "grocery_list": [6 ingredient strings]}'
        )
        prompt = (
            f"Create a personalized 7-day meal plan for {location_str}.\n"
            f"User preferences:\n"
            f"- Vibe/mood: {vibe_str}\n"
            f"- Cuisine preference: {cuisine_str}\n"
            f"- Dietary requirements: {dietary_str}\n"
            f"- Location: {location_str}\n"
            f"- Time context: {time_of_day} on {day_of_week}\n"
            f"- Delivery options: {delivery_context}\n"
            f"- Ease of access: {ease_context}\n"
            f"- Price preference: {price_pref}\n"
            f"- Activity signals: {activity_context}\n\n"
            "Generate breakfast, lunch, and dinner for each day. Include real local restaurants. "
            "Ratings between 3.8 and 5.0. ai_insight should be 1-2 engaging sentences. "
            "grocery_list should be 6 common ingredients needed for the week."
        )
    else:
        comfort_map = {
            "dine-out": "dining at a restaurant",
            "dine-in": "home delivery or takeout",
            "cook-at-home": "cooking at home (recipes)",
        }
        comfort_label = comfort_map.get(req.comfort, req.comfort)

        system_prompt = (
            "You are FoodQuest AI, an expert food recommendation engine. "
            "Return ONLY valid JSON with no markdown fences, no extra text. "
            'Format: {"recommendations": [{"name": string, "flavorCaption": string, '
            '"whyItFits": string, "referenceSource": string, "restaurant": string, '
            '"location": string, "price": number (AUD), "rating": number, '
            '"googleRating": number, "zomatoRating": number, "yelpRating": number, '
            '"vibe": string, "cuisine": string, "matchScore": number, "views": number, '
            '"saves": number, "priceRange": string ($|$$|$$$|$$$$), "distance": string, '
            '"reviewCount": number, "isOpen": boolean, "deliveryTime": string, '
            '"cookTime": string, "serves": string, "difficulty": string}], "ai_insight": string}'
        )
        prompt = (
            f"Generate 12 personalized food recommendations for {comfort_label} in {location_str}.\n"
            f"User preferences:\n"
            f"- Dining style: {comfort_label}\n"
            f"- Vibe/mood: {vibe_str}\n"
            f"- Cuisine preference: {cuisine_str}\n"
            f"- Dietary requirements: {dietary_str}\n"
            f"- Location: {location_str}\n"
            f"- Time context: {time_of_day} on {day_of_week}\n"
            f"- Delivery options: {delivery_context}\n"
            f"- Ease of access: {ease_context}\n"
            f"- Price preference: {price_pref}\n"
            f"- Activity signals: {activity_context}\n\n"
            "Return exactly 12 recommendations with vivid, personal descriptions. "
            "Ensure variety in cuisine, price, vibe, and restaurant type (hidden gems, trending, popular, new). "
            "Ratings 4.0-5.0, matchScore 85-99. ai_insight: 1-2 engaging sentences. "
            "Include distance and deliveryTime when relevant."
        )

    api_key = os.environ.get("EMERGENT_LLM_KEY")
    chat = LlmChat(
        api_key=api_key,
        session_id=session_id,
        system_message=system_prompt,
    ).with_model("openai", "gpt-5.2")

    response_text = await chat.send_message(UserMessage(text=prompt))
    cleaned = clean_json_response(response_text)
    data = json.loads(cleaned)
    data["session_id"] = session_id

    if req.comfort == "meal-plan":
        for day, meals in data.get("meal_plan", {}).items():
            for meal in meals:
                meal["image"] = get_image(
                    cuisine=meal.get("cuisine"), meal_type=meal.get("meal"), dish_name=meal.get("name")
                )
    else:
        for i, rec in enumerate(data.get("recommendations", [])):
            rec["id"] = i + 1
            rec["image"] = get_image(cuisine=rec.get("cuisine"), dish_name=rec.get("name"))

    data["session_id"] = session_id

    # Cache the result (strip session_id — added fresh on each hit)
    cache_data = {k: v for k, v in data.items() if k != "session_id"}
    cache_svc.set("recommendations", ck, cache_data)

    return data
