from fastapi import APIRouter, Query, HTTPException, Request
from pydantic import BaseModel
from typing import Optional
import httpx
import os
import uuid
import logging
from datetime import datetime, timezone

from routes.auth import get_user_from_request

router = APIRouter(prefix="/location", tags=["location"])
logger = logging.getLogger(__name__)

GOOGLE_PLACES_API_KEY = os.environ.get('GOOGLE_PLACES_API_KEY', '')
PLACES_API_BASE = "https://places.googleapis.com/v1"

def _get_headers(field_mask: str) -> dict:
    return {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": GOOGLE_PLACES_API_KEY,
        "X-Goog-FieldMask": field_mask
    }

@router.get("/autocomplete")
async def autocomplete_location(query: str = Query(..., min_length=2)):
    """
    Google Places Autocomplete (New API) - returns place predictions as user types
    Similar to Uber's address search functionality
    """
    if not GOOGLE_PLACES_API_KEY:
        raise HTTPException(status_code=500, detail="Google Places API key not configured")
    
    # Use Places API (New) Autocomplete
    payload = {
        "input": query,
        "includedPrimaryTypes": ["locality", "sublocality", "postal_code", "administrative_area_level_1"]
    }
    
    field_mask = "suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.structuredFormat"
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                f"{PLACES_API_BASE}/places:autocomplete",
                json=payload,
                headers=_get_headers(field_mask)
            )
            
            if response.status_code != 200:
                logger.error(f"Places Autocomplete failed: {response.status_code} - {response.text}")
                return {"predictions": [], "error": response.text}
            
            data = response.json()
            suggestions = data.get("suggestions", [])
            
            # Transform to simpler format
            predictions = []
            for suggestion in suggestions:
                pred = suggestion.get("placePrediction", {})
                structured = pred.get("structuredFormat", {})
                predictions.append({
                    "place_id": pred.get("placeId"),
                    "description": pred.get("text", {}).get("text", ""),
                    "structured_formatting": {
                        "main_text": structured.get("mainText", {}).get("text", ""),
                        "secondary_text": structured.get("secondaryText", {}).get("text", "")
                    }
                })
            
            return {"predictions": predictions}
            
    except Exception as e:
        logger.error(f"Autocomplete error: {e}")
        return {"predictions": [], "error": str(e)}


@router.get("/details")
async def get_place_details(place_id: str = Query(...)):
    """
    Get full place details including lat/lng from place_id
    Used after user selects a place from autocomplete
    """
    if not GOOGLE_PLACES_API_KEY:
        raise HTTPException(status_code=500, detail="Google Places API key not configured")
    
    field_mask = "displayName,formattedAddress,location,addressComponents"
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(
                f"{PLACES_API_BASE}/places/{place_id}",
                headers=_get_headers(field_mask)
            )
            
            if response.status_code != 200:
                logger.error(f"Place details failed: {response.status_code} - {response.text}")
                raise HTTPException(status_code=400, detail=f"Place details error: {response.text}")
            
            data = response.json()
            location = data.get("location", {})
            
            # Extract city from address components
            city = None
            for component in data.get("addressComponents", []):
                types = component.get("types", [])
                if "locality" in types:
                    city = component.get("longText")
                    break
                elif "administrative_area_level_2" in types:
                    city = component.get("longText")
            
            return {
                "lat": location.get("latitude"),
                "lng": location.get("longitude"),
                "formatted_address": data.get("formattedAddress"),
                "name": data.get("displayName", {}).get("text"),
                "city": city
            }
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Place details error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/reverse-geocode")
async def reverse_geocode(lat: float = Query(...), lng: float = Query(...)):
    """
    Convert coordinates to address (used with GPS location)
    """
    if not GOOGLE_PLACES_API_KEY:
        raise HTTPException(status_code=500, detail="Google Places API key not configured")
    
    url = "https://maps.googleapis.com/maps/api/geocode/json"
    params = {
        "latlng": f"{lat},{lng}",
        "key": GOOGLE_PLACES_API_KEY,
        "language": "en"
    }
    
    async with httpx.AsyncClient() as client:
        response = await client.get(url, params=params)
        data = response.json()
        
        if data.get("status") != "OK":
            raise HTTPException(status_code=400, detail=f"Geocoding error: {data.get('status')}")
        
        results = data.get("results", [])
        if not results:
            return {"formatted_address": "Unknown location", "city": None}
        
        result = results[0]
        
        # Extract city
        city = None
        for component in result.get("address_components", []):
            if "locality" in component.get("types", []):
                city = component.get("long_name")
                break
            elif "administrative_area_level_2" in component.get("types", []):
                city = component.get("long_name")
        
        return {
            "formatted_address": result.get("formatted_address"),
            "city": city,
            "place_id": result.get("place_id")
        }



# ── Saved Places (Home, Work, Favorites) ─────────────────────────────────

class SavedPlaceCreate(BaseModel):
    type: str  # 'home', 'work', 'favorite'
    label: Optional[str] = None
    display_name: str
    city: Optional[str] = None
    place_id: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    description: Optional[str] = None


@router.get("/saved-places")
async def get_saved_places(request: Request):
    """Get all saved places for the authenticated user."""
    user = await get_user_from_request(request)
    db = request.app.state.db
    places = await db.saved_places.find(
        {"user_id": user["user_id"]}, {"_id": 0}
    ).sort("saved_at", -1).to_list(50)
    return {"places": places}


@router.post("/saved-places")
async def save_place(body: SavedPlaceCreate, request: Request):
    """Save a place (Home, Work, or custom Favorite). Home/Work are upserted."""
    user = await get_user_from_request(request)
    db = request.app.state.db

    if body.type not in ("home", "work", "favorite"):
        raise HTTPException(status_code=400, detail="Type must be home, work, or favorite")

    label = body.label or ("Home" if body.type == "home" else "Work" if body.type == "work" else "Favorite")

    doc = {
        "place_record_id": f"sp_{uuid.uuid4().hex[:10]}",
        "user_id": user["user_id"],
        "type": body.type,
        "label": label,
        "display_name": body.display_name,
        "city": body.city,
        "place_id": body.place_id,
        "lat": body.lat,
        "lng": body.lng,
        "description": body.description or body.display_name,
        "saved_at": datetime.now(timezone.utc).isoformat(),
    }

    # Home and Work are unique per user — upsert
    if body.type in ("home", "work"):
        await db.saved_places.delete_many({"user_id": user["user_id"], "type": body.type})

    await db.saved_places.insert_one(doc)
    return {"place": {k: v for k, v in doc.items() if k != "_id"}}


@router.delete("/saved-places/{place_record_id}")
async def delete_saved_place(place_record_id: str, request: Request):
    """Delete a saved place by its record id."""
    user = await get_user_from_request(request)
    db = request.app.state.db
    res = await db.saved_places.delete_one(
        {"place_record_id": place_record_id, "user_id": user["user_id"]}
    )
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Saved place not found")
    return {"deleted": True}


@router.get("/recent-places")
async def get_recent_places(request: Request):
    """Get the last 5 locations the user selected."""
    user = await get_user_from_request(request)
    db = request.app.state.db
    places = await db.recent_places.find(
        {"user_id": user["user_id"]}, {"_id": 0}
    ).sort("used_at", -1).to_list(5)
    return {"places": places}


@router.post("/recent-places")
async def add_recent_place(body: SavedPlaceCreate, request: Request):
    """Track a recently used location. Keeps max 5 per user."""
    user = await get_user_from_request(request)
    db = request.app.state.db

    # Remove duplicate if already exists
    await db.recent_places.delete_many(
        {"user_id": user["user_id"], "place_id": body.place_id}
    )

    doc = {
        "recent_id": f"rp_{uuid.uuid4().hex[:10]}",
        "user_id": user["user_id"],
        "display_name": body.display_name,
        "city": body.city,
        "place_id": body.place_id,
        "lat": body.lat,
        "lng": body.lng,
        "description": body.description or body.display_name,
        "used_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.recent_places.insert_one(doc)

    # Trim to last 5
    all_recent = await db.recent_places.find(
        {"user_id": user["user_id"]}, {"_id": 0, "recent_id": 1}
    ).sort("used_at", -1).to_list(100)
    if len(all_recent) > 5:
        ids_to_delete = [r["recent_id"] for r in all_recent[5:]]
        await db.recent_places.delete_many(
            {"user_id": user["user_id"], "recent_id": {"$in": ids_to_delete}}
        )

    return {"place": {k: v for k, v in doc.items() if k != "_id"}}


@router.delete("/recent-places")
async def clear_recent_places(request: Request):
    """Clear all recent places for the user."""
    user = await get_user_from_request(request)
    db = request.app.state.db
    await db.recent_places.delete_many({"user_id": user["user_id"]})
    return {"cleared": True}
