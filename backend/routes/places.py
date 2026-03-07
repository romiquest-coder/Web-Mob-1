"""
Places API Routes - Real restaurant/venue data from Google Places
"""
from fastapi import APIRouter, Query
from typing import Optional, List
import logging
from services.google_places import get_places_service, PlaceDetails

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/places")


@router.get("/nearby")
async def search_nearby_places(
    lat: float = Query(..., description="Latitude"),
    lng: float = Query(..., description="Longitude"),
    radius: int = Query(1500, ge=100, le=50000, description="Search radius in meters"),
    types: Optional[str] = Query(None, description="Comma-separated place types"),
    limit: int = Query(20, ge=1, le=20, description="Max results")
):
    """
    Search for restaurants/venues near a location using Google Places API.
    Returns real venue data with ratings, photos, and details.
    """
    service = get_places_service()
    
    place_types = types.split(",") if types else ["restaurant", "cafe", "bar"]
    
    places = await service.search_nearby(
        latitude=lat,
        longitude=lng,
        radius_meters=radius,
        place_types=place_types,
        max_results=limit
    )
    
    # Convert to response format
    results = []
    for place in places:
        photo_url = None
        if place.photos:
            photo_url = await service.get_photo_url(place.photos[0].name, max_width=600, max_height=400)
        
        results.append({
            "place_id": place.place_id,
            "name": place.name,
            "address": place.address,
            "location": {
                "lat": place.latitude,
                "lng": place.longitude
            },
            "rating": place.rating,
            "user_ratings_total": place.user_ratings_total,
            "price_level": place.price_level,
            "price_symbol": "$" * (place.price_level or 2),
            "types": place.types,
            "photo_url": photo_url,
            "distance_km": place.distance_km,
            "dine_in": place.dine_in,
            "takeout": place.takeout,
            "delivery": place.delivery
        })
    
    return {
        "places": results,
        "count": len(results),
        "center": {"lat": lat, "lng": lng},
        "radius": radius
    }


@router.get("/search")
async def search_places_text(
    q: str = Query(..., min_length=1, description="Search query"),
    lat: Optional[float] = Query(None, description="Latitude for location bias"),
    lng: Optional[float] = Query(None, description="Longitude for location bias"),
    limit: int = Query(20, ge=1, le=20, description="Max results")
):
    """
    Search for restaurants/venues using text query.
    E.g., "Italian restaurants in Sydney CBD"
    """
    service = get_places_service()
    
    places = await service.search_text(
        query=q,
        latitude=lat,
        longitude=lng,
        max_results=limit
    )
    
    results = []
    for place in places:
        photo_url = None
        if place.photos:
            photo_url = await service.get_photo_url(place.photos[0].name, max_width=600, max_height=400)
        
        results.append({
            "place_id": place.place_id,
            "name": place.name,
            "address": place.address,
            "location": {
                "lat": place.latitude,
                "lng": place.longitude
            },
            "rating": place.rating,
            "user_ratings_total": place.user_ratings_total,
            "price_level": place.price_level,
            "price_symbol": "$" * (place.price_level or 2),
            "types": place.types,
            "photo_url": photo_url,
            "distance_km": place.distance_km,
            "dine_in": place.dine_in,
            "takeout": place.takeout,
            "delivery": place.delivery
        })
    
    return {
        "query": q,
        "places": results,
        "count": len(results)
    }


@router.get("/details/{place_id}")
async def get_place_details(place_id: str):
    """
    Get comprehensive details for a specific place.
    Includes ratings, reviews, opening hours, dining options.
    """
    service = get_places_service()
    
    place = await service.get_place_details(place_id)
    
    if not place:
        return {"error": "Place not found", "place_id": place_id}
    
    # Get photo URLs
    photo_urls = []
    for photo in place.photos[:5]:
        url = await service.get_photo_url(photo.name, max_width=800, max_height=600)
        if url:
            photo_urls.append(url)
    
    return {
        "place_id": place.place_id,
        "name": place.name,
        "address": place.address,
        "location": {
            "lat": place.latitude,
            "lng": place.longitude
        },
        "rating": place.rating,
        "user_ratings_total": place.user_ratings_total,
        "price_level": place.price_level,
        "price_symbol": "$" * (place.price_level or 2),
        "phone": place.phone,
        "website": place.website,
        "opening_hours": place.opening_hours,
        "types": place.types,
        "photos": photo_urls,
        "reviews": [
            {
                "author": r.author_name,
                "rating": r.rating,
                "text": r.text,
                "time": r.time_description
            }
            for r in place.reviews
        ],
        "dining_options": {
            "dine_in": place.dine_in,
            "takeout": place.takeout,
            "delivery": place.delivery,
            "reservable": place.reservable,
            "serves_vegetarian": place.serves_vegetarian
        }
    }


@router.get("/photo")
async def get_place_photo(
    name: str = Query(..., description="Photo resource name from Places API"),
    width: int = Query(400, ge=1, le=1600),
    height: int = Query(400, ge=1, le=1600)
):
    """
    Get a photo URL for a place.
    """
    service = get_places_service()
    url = await service.get_photo_url(name, max_width=width, max_height=height)
    
    if url:
        return {"url": url}
    return {"error": "Could not generate photo URL"}


@router.get("/image")
async def get_place_image_by_query(
    q: str = Query(..., min_length=1, description="Dish or venue name to search"),
    w: int = Query(600, ge=100, le=1600),
    h: int = Query(400, ge=100, le=1200)
):
    """
    Quick endpoint: returns a single Google Places photo URL for a text query.
    Used as smart image fallback when no image is available.
    """
    service = get_places_service()
    places = await service.search_text(query=q, max_results=1)
    if places and places[0].photos:
        url = await service.get_photo_url(places[0].photos[0].name, max_width=w, max_height=h)
        if url:
            return {"url": url, "place_id": places[0].place_id, "name": places[0].name}
    return {"url": None}
