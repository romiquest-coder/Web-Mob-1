"""
Google Places API Integration Service
Provides real restaurant/venue search, details, photos, ratings for FoodQuest
"""
import os
import logging
import httpx
from typing import Optional, List, Dict, Any
from pydantic import BaseModel

logger = logging.getLogger(__name__)

# Google Places API (New) configuration
PLACES_API_BASE = "https://places.googleapis.com/v1"


class PlacePhoto(BaseModel):
    name: str
    width_px: int = 0
    height_px: int = 0
    url: Optional[str] = None


class PlaceReview(BaseModel):
    author_name: str
    rating: int
    text: str
    time_description: Optional[str] = None


class PlaceDetails(BaseModel):
    place_id: str
    name: str
    address: str
    latitude: float
    longitude: float
    rating: Optional[float] = None
    user_ratings_total: Optional[int] = None
    price_level: Optional[int] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    opening_hours: Optional[Dict] = None
    types: List[str] = []
    photos: List[PlacePhoto] = []
    reviews: List[PlaceReview] = []
    serves_vegetarian: Optional[bool] = None
    dine_in: Optional[bool] = None
    takeout: Optional[bool] = None
    delivery: Optional[bool] = None
    reservable: Optional[bool] = None
    distance_km: Optional[float] = None


class GooglePlacesService:
    """Service for Google Places API (New) integration"""
    
    def __init__(self):
        self.api_key = os.environ.get("GOOGLE_PLACES_API_KEY")
        if not self.api_key:
            logger.warning("GOOGLE_PLACES_API_KEY not set - Places API disabled")
    
    def _get_headers(self, field_mask: str) -> Dict[str, str]:
        return {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": self.api_key,
            "X-Goog-FieldMask": field_mask
        }
    
    async def search_nearby(
        self,
        latitude: float,
        longitude: float,
        radius_meters: int = 1500,
        place_types: List[str] = None,
        max_results: int = 20
    ) -> List[PlaceDetails]:
        """
        Search for restaurants/venues near a location.
        """
        if not self.api_key:
            logger.warning("Places API key not configured")
            return []
        
        place_types = place_types or ["restaurant", "cafe", "bar"]
        
        payload = {
            "includedTypes": place_types,
            "maxResultCount": min(max_results, 20),
            "locationRestriction": {
                "circle": {
                    "center": {
                        "latitude": latitude,
                        "longitude": longitude
                    },
                    "radius": radius_meters
                }
            }
        }
        
        field_mask = (
            "places.id,places.displayName,places.formattedAddress,"
            "places.location,places.rating,places.userRatingCount,"
            "places.priceLevel,places.types,places.photos,"
            "places.regularOpeningHours,places.delivery,places.dineIn,"
            "places.takeout,places.servesVegetarianFood"
        )
        
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    f"{PLACES_API_BASE}/places:searchNearby",
                    json=payload,
                    headers=self._get_headers(field_mask)
                )
                
                if response.status_code != 200:
                    logger.error(f"Places API nearby search failed: {response.status_code} - {response.text}")
                    return []
                
                data = response.json()
                places = []
                
                for place_data in data.get("places", []):
                    place = self._parse_place(place_data, latitude, longitude)
                    if place:
                        places.append(place)
                
                return places
                
        except Exception as e:
            logger.error(f"Places API nearby search error: {e}")
            return []
    
    async def search_text(
        self,
        query: str,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
        max_results: int = 20
    ) -> List[PlaceDetails]:
        """
        Search for restaurants/venues using text query.
        """
        if not self.api_key:
            logger.warning("Places API key not configured")
            return []
        
        payload = {
            "textQuery": query,
            "pageSize": min(max_results, 20)
        }
        
        # Add location bias if provided
        if latitude and longitude:
            payload["locationBias"] = {
                "circle": {
                    "center": {
                        "latitude": latitude,
                        "longitude": longitude
                    },
                    "radius": 5000.0
                }
            }
        
        field_mask = (
            "places.id,places.displayName,places.formattedAddress,"
            "places.location,places.rating,places.userRatingCount,"
            "places.priceLevel,places.types,places.photos,"
            "places.regularOpeningHours,places.delivery,places.dineIn,"
            "places.takeout,places.servesVegetarianFood"
        )
        
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    f"{PLACES_API_BASE}/places:searchText",
                    json=payload,
                    headers=self._get_headers(field_mask)
                )
                
                if response.status_code != 200:
                    logger.error(f"Places API text search failed: {response.status_code} - {response.text}")
                    return []
                
                data = response.json()
                places = []
                
                for place_data in data.get("places", []):
                    place = self._parse_place(place_data, latitude, longitude)
                    if place:
                        places.append(place)
                
                return places
                
        except Exception as e:
            logger.error(f"Places API text search error: {e}")
            return []
    
    async def get_place_details(self, place_id: str) -> Optional[PlaceDetails]:
        """
        Get comprehensive details for a specific place.
        """
        if not self.api_key:
            return None
        
        field_mask = (
            "displayName,formattedAddress,location,rating,userRatingCount,"
            "priceLevel,formattedPhoneNumber,websiteUri,regularOpeningHours,"
            "types,photos,reviews,editorialSummary,servesVegetarianFood,"
            "dineIn,takeout,delivery,reservable"
        )
        
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.get(
                    f"{PLACES_API_BASE}/places/{place_id}",
                    headers=self._get_headers(field_mask)
                )
                
                if response.status_code != 200:
                    logger.error(f"Places API details failed: {response.status_code}")
                    return None
                
                data = response.json()
                return self._parse_place(data, place_id=place_id)
                
        except Exception as e:
            logger.error(f"Places API details error: {e}")
            return None
    
    async def get_photo_url(
        self,
        photo_name: str,
        max_width: int = 400,
        max_height: int = 400
    ) -> Optional[str]:
        """
        Get a photo URL for a place photo.
        """
        if not self.api_key:
            return None
        
        # The photo URL format for Places API (New)
        return f"{PLACES_API_BASE}/{photo_name}/media?maxHeightPx={max_height}&maxWidthPx={max_width}&key={self.api_key}"
    
    def _parse_place(
        self,
        data: Dict[str, Any],
        ref_lat: Optional[float] = None,
        ref_lng: Optional[float] = None,
        place_id: Optional[str] = None
    ) -> Optional[PlaceDetails]:
        """Parse raw API response into PlaceDetails model."""
        try:
            display_name = data.get("displayName", {})
            location = data.get("location", {})
            
            lat = location.get("latitude", 0)
            lng = location.get("longitude", 0)
            
            # Calculate distance if reference point provided
            distance_km = None
            if ref_lat and ref_lng and lat and lng:
                from math import radians, cos, sin, sqrt, atan2
                R = 6371  # Earth's radius in km
                
                lat1, lon1 = radians(ref_lat), radians(ref_lng)
                lat2, lon2 = radians(lat), radians(lng)
                
                dlat = lat2 - lat1
                dlon = lon2 - lon1
                
                a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
                c = 2 * atan2(sqrt(a), sqrt(1-a))
                distance_km = round(R * c, 1)
            
            # Parse photos
            photos = []
            for photo_data in data.get("photos", [])[:5]:
                photo = PlacePhoto(
                    name=photo_data.get("name", ""),
                    width_px=photo_data.get("widthPx", 0),
                    height_px=photo_data.get("heightPx", 0)
                )
                photos.append(photo)
            
            # Parse reviews
            reviews = []
            for review_data in data.get("reviews", [])[:5]:
                author = review_data.get("authorAttribution", {})
                review = PlaceReview(
                    author_name=author.get("displayName", "Anonymous"),
                    rating=review_data.get("rating", 0),
                    text=review_data.get("text", {}).get("text", ""),
                    time_description=review_data.get("relativePublishTimeDescription")
                )
                reviews.append(review)
            
            # Parse price level
            price_level = None
            price_str = data.get("priceLevel")
            if price_str:
                price_map = {
                    "PRICE_LEVEL_FREE": 0,
                    "PRICE_LEVEL_INEXPENSIVE": 1,
                    "PRICE_LEVEL_MODERATE": 2,
                    "PRICE_LEVEL_EXPENSIVE": 3,
                    "PRICE_LEVEL_VERY_EXPENSIVE": 4
                }
                price_level = price_map.get(price_str, 2)
            
            return PlaceDetails(
                place_id=place_id or data.get("id", ""),
                name=display_name.get("text", "Unknown"),
                address=data.get("formattedAddress", ""),
                latitude=lat,
                longitude=lng,
                rating=data.get("rating"),
                user_ratings_total=data.get("userRatingCount"),
                price_level=price_level,
                phone=data.get("formattedPhoneNumber"),
                website=data.get("websiteUri"),
                opening_hours=data.get("regularOpeningHours"),
                types=data.get("types", []),
                photos=photos,
                reviews=reviews,
                serves_vegetarian=data.get("servesVegetarianFood"),
                dine_in=data.get("dineIn"),
                takeout=data.get("takeout"),
                delivery=data.get("delivery"),
                reservable=data.get("reservable"),
                distance_km=distance_km
            )
            
        except Exception as e:
            logger.error(f"Error parsing place data: {e}")
            return None


# Singleton instance
_places_service: Optional[GooglePlacesService] = None


def get_places_service() -> GooglePlacesService:
    """Get or create Places service singleton."""
    global _places_service
    if _places_service is None:
        _places_service = GooglePlacesService()
    return _places_service
