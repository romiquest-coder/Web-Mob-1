"""
FoodCard Creation API - AI-powered food card generation from images
Snap/upload a photo → AI identifies dish, generates card with info
"""
from fastapi import APIRouter, Request, UploadFile, File, Form
from pydantic import BaseModel
from typing import Optional, List
import uuid
import json
import os
import base64
import logging
import httpx
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/foodcard")


class FoodCardCreateRequest(BaseModel):
    image_url: Optional[str] = None
    image_base64: Optional[str] = None
    location: Optional[str] = None
    venue_name: Optional[str] = None
    notes: Optional[str] = None


class FoodCardResponse(BaseModel):
    card_id: str
    dish_name: str
    description: str
    cuisine: str
    ingredients: List[str]
    vibe: str
    macros: Optional[dict]
    hashtags: List[str]
    location_tag: Optional[str]
    verification_status: str
    suggested_caption: str
    image_url: str


def clean_json_response(text: str) -> str:
    text = text.strip()
    if text.startswith("```"):
        lines = text.split("\n")
        lines = lines[1:]
        end = next((i for i, line in enumerate(lines) if line.strip() == "```"), len(lines))
        text = "\n".join(lines[:end])
    return text.strip()


@router.post("/analyze-gemini")
async def analyze_food_image_gemini(req: FoodCardCreateRequest, request: Request):
    """
    Enhanced food image analysis using Gemini's multimodal capabilities.
    Returns more detailed nutrition, ingredients, and allergen information.
    """
    from services.gemini_vision import get_gemini_service
    
    if not req.image_url and not req.image_base64:
        return {"error": "Either image_url or image_base64 is required"}
    
    card_id = f"fc_{uuid.uuid4().hex[:12]}"
    
    try:
        service = get_gemini_service()
        
        context = ""
        if req.venue_name:
            context += f"Restaurant/Venue: {req.venue_name}. "
        if req.location:
            context += f"Location: {req.location}. "
        
        result = await service.analyze_food_image(
            image_base64=req.image_base64,
            image_url=req.image_url,
            additional_context=context
        )
        
        if "error" in result and "dish_name" not in result:
            # Fallback to GPT-5.2 if Gemini fails
            logger.warning(f"Gemini analysis failed, falling back to GPT: {result.get('error')}")
            return await analyze_food_image(req, request)
        
        # Merge Gemini result with our card format
        return {
            "card_id": card_id,
            "dish_name": result.get("dish_name", "Unknown Dish"),
            "description": result.get("description", ""),
            "cuisine": result.get("cuisine", "Various"),
            "ingredients": result.get("ingredients", []),
            "allergens": result.get("allergens", []),
            "dietary_tags": result.get("dietary_tags", []),
            "vibe": result.get("presentation_quality", "Casual").replace("fine-dining", "Elegant"),
            "macros": result.get("estimated_nutrition", {
                "estimated_calories": 0,
                "protein_g": 0,
                "carbs_g": 0,
                "fat_g": 0
            }),
            "hashtags": ["#FoodQuest", f"#{result.get('cuisine', 'Food').replace(' ', '')}"],
            "suggested_caption": f"{result.get('dish_name', 'Delicious food')} - {result.get('description', '')}",
            "confidence": result.get("confidence", 0.85),
            "health_score": result.get("health_score", 5),
            "suggested_pairings": result.get("suggested_pairings", []),
            "serving_size": result.get("serving_size", "1 serving"),
            "preparation_style": result.get("preparation_style", "cooked"),
            "source": "gemini_vision",
            "verification_status": "AI Validated"
        }
        
    except Exception as e:
        logger.error(f"Gemini analysis error: {e}")
        # Fallback to GPT-5.2
        return await analyze_food_image(req, request)


@router.post("/analyze")
async def analyze_food_image(req: FoodCardCreateRequest, request: Request):
    """
    Analyze a food image and generate a FoodCard with AI-identified details.
    Accepts either image_url or image_base64.
    """
    if not req.image_url and not req.image_base64:
        return {"error": "Either image_url or image_base64 is required"}

    session_id = str(uuid.uuid4())
    
    system_prompt = """You are FoodQuest's AI food analyzer. You identify food from images and generate rich, accurate metadata.

Return ONLY valid JSON with no markdown fences.

Format:
{
  "dish_name": "Exact dish name (be specific, e.g., 'Eggs Benedict with Smoked Salmon' not just 'Breakfast')",
  "description": "Enticing 1-2 sentence description of the dish",
  "cuisine": "Primary cuisine type (Italian, Japanese, Thai, etc.)",
  "ingredients": ["ingredient1", "ingredient2", "ingredient3", ...],
  "vibe": "One word: Comfort, Elegant, Casual, Healthy, Indulgent, Fresh, Rustic, Modern",
  "macros": {
    "estimated_calories": 500,
    "protein_g": 25,
    "carbs_g": 40,
    "fat_g": 20
  },
  "hashtags": ["#FoodQuest", "#CuisineType", "#DishType", "#Location"],
  "dietary_tags": ["Vegetarian", "Contains Gluten", etc.],
  "suggested_caption": "A perfect Instagram caption for this dish (include emojis)",
  "confidence": 0.95,
  "similar_dishes": ["Similar dish 1", "Similar dish 2"]
}

Be accurate with dish identification. If unsure, indicate lower confidence."""

    location_context = f"Location: {req.location}" if req.location else ""
    venue_context = f"Venue: {req.venue_name}" if req.venue_name else ""
    notes_context = f"User notes: {req.notes}" if req.notes else ""

    prompt = f"""Analyze this food image and identify the dish.
{location_context}
{venue_context}
{notes_context}

Provide detailed, accurate information about the dish shown in the image."""

    try:
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        chat = LlmChat(api_key=api_key, session_id=session_id, system_message=system_prompt).with_model("openai", "gpt-5.2")
        
        # Prepare image content
        image_base64 = req.image_base64
        
        # If URL provided, fetch and convert to base64
        if req.image_url and not image_base64:
            try:
                async with httpx.AsyncClient() as client:
                    img_response = await client.get(req.image_url, timeout=30.0)
                    if img_response.status_code == 200:
                        image_base64 = base64.b64encode(img_response.content).decode('utf-8')
            except Exception as e:
                logger.warning(f"Could not fetch image from URL: {e}")
        
        if not image_base64:
            return {
                "error": "Could not process image",
                "card_id": f"fc_{uuid.uuid4().hex[:12]}",
                "dish_name": "Unknown Dish",
                "description": "Could not analyze the image. Please try again.",
                "cuisine": "Various",
                "ingredients": [],
                "vibe": "Casual",
                "hashtags": ["#FoodQuest"],
                "verification_status": "Pending Review"
            }
        
        # Create image content for vision
        image_content = ImageContent(image_base64=image_base64)
        
        # Send message with image
        response_text = await chat.send_message(
            UserMessage(text=prompt, file_contents=[image_content])
        )
        
        data = json.loads(clean_json_response(response_text))
        
        # Generate card ID
        card_id = f"fc_{uuid.uuid4().hex[:12]}"
        
        # Add location hashtag if provided
        if req.location:
            city = req.location.split(',')[0].strip().replace(' ', '')
            if f"#{city}Eats" not in data.get("hashtags", []):
                data["hashtags"] = data.get("hashtags", []) + [f"#{city}Eats"]
        
        return {
            "card_id": card_id,
            "dish_name": data.get("dish_name", "Unknown Dish"),
            "description": data.get("description", ""),
            "cuisine": data.get("cuisine", "Various"),
            "ingredients": data.get("ingredients", []),
            "vibe": data.get("vibe", "Casual"),
            "macros": data.get("macros"),
            "hashtags": data.get("hashtags", ["#FoodQuest"]),
            "dietary_tags": data.get("dietary_tags", []),
            "location_tag": req.location,
            "venue_name": req.venue_name,
            "verification_status": "AI Validated",
            "confidence": data.get("confidence", 0.8),
            "suggested_caption": data.get("suggested_caption", ""),
            "similar_dishes": data.get("similar_dishes", []),
            "image_url": req.image_url or "",
            "created_at": datetime.now(timezone.utc).isoformat()
        }

    except Exception as e:
        logger.error(f"FoodCard analyze error: {e}")
        return {
            "error": "Could not analyze image",
            "card_id": f"fc_{uuid.uuid4().hex[:12]}",
            "dish_name": "Unknown Dish",
            "description": "Could not identify this dish. Try a clearer photo.",
            "cuisine": "Various",
            "ingredients": [],
            "vibe": "Casual",
            "macros": None,
            "hashtags": ["#FoodQuest"],
            "location_tag": req.location,
            "verification_status": "Pending Review",
            "suggested_caption": "Enjoying some delicious food! 🍽️",
            "image_url": req.image_url or ""
        }


class UnifiedAnalyzeRequest(BaseModel):
    image_base64: Optional[str] = None
    image_url: Optional[str] = None
    location: Optional[str] = None
    venue_name: Optional[str] = None
    quest_context: Optional[dict] = None  # {quest_id, title, blurb}
    mode: str = "post"  # post | quest_verify | repost


@router.post("/analyze-unified")
async def analyze_unified(req: UnifiedAnalyzeRequest, request: Request):
    """
    Unified FoodCard analysis — single endpoint for all creation flows.
    Enhanced Gemini prompt with quest context, caption generation, quality check.
    """
    EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY", "")
    if not req.image_base64 and not req.image_url:
        return {"error": "Image required"}

    # Fetch image as base64 if only URL
    image_b64 = req.image_base64
    if req.image_url and not image_b64:
        try:
            async with httpx.AsyncClient(timeout=15) as client:
                r = await client.get(req.image_url)
                if r.status_code == 200:
                    image_b64 = base64.b64encode(r.content).decode('utf-8')
        except Exception:
            pass

    if not image_b64:
        return {"error": "Could not process image"}

    quest_prompt = ""
    if req.quest_context:
        quest_prompt = f"""
QUEST CONTEXT: This upload is verifying a Daily Quest.
Quest title: {req.quest_context.get('title', '')}
Quest description: {req.quest_context.get('blurb', '')}
Determine if the uploaded dish matches the quest. Set quest_match to true/false."""

    location_str = req.location or "unknown location"
    venue_str = req.venue_name or ""

    prompt = f"""You are FoodQuest's AI food analyst — a GLOBAL food discovery platform.
Current user location: {location_str}.
{f'Restaurant: {venue_str}.' if venue_str else ''}
{quest_prompt}

Analyze this food photo and return ONLY valid JSON (no markdown):
{{
  "dish_name": "Name of the dish",
  "cuisine": "Cuisine type",
  "description": "2 sentence appetizing description relevant to the location",
  "dietary_tags": ["vegan", "gluten-free", etc or empty],
  "key_ingredients": ["ingredient1", "ingredient2"],
  "confidence": 85,
  "share_caption": "Witty fun caption for sharing (include emoji, max 120 chars, reference the location if known)",
  "suggested_hashtags": ["localcityfood", "foodquest", "cuisine_tag"],
  "nearby_gem_suggestion": "One short nearby similar spot suggestion based on user location or empty string",
  "quality_warning": "Warning if blurry/non-food or empty string",
  {"'quest_match': true/false, 'quest_completion_suggestion': 'suggestion text'," if req.quest_context else ""}
  "health_score": 7
}}"""

    try:
        chat = LlmChat(api_key=EMERGENT_KEY, session_id=f"foodcard_{os.urandom(4).hex()}")
        chat = chat.with_model("gemini", "gemini-2.5-flash")
        result = await chat.send_message(UserMessage(
            content=prompt,
            images=[ImageContent(base64_data=image_b64, media_type="image/jpeg")]
        ))
        text = result.text.strip()
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()
        data = json.loads(text)
        data["source"] = "gemini_unified"
        return data
    except Exception as e:
        logger.error(f"Unified analysis failed: {e}")
        # Fallback: return basic structure for manual fill
        return {
            "dish_name": "",
            "cuisine": "",
            "description": "",
            "dietary_tags": [],
            "confidence": 0,
            "share_caption": "",
            "suggested_hashtags": ["FoodQuest"],
            "quality_warning": "",
            "source": "fallback",
        }



@router.post("/create")
async def create_foodcard(
    request: Request,
    image_url: str = Form(None),
    dish_name: str = Form(...),
    description: str = Form(None),
    cuisine: str = Form(None),
    venue_name: str = Form(None),
    location: str = Form(None),
    vibe: str = Form(None),
    hashtags: str = Form(None),  # comma-separated
    is_promoted: str = Form(None),  # "true" if user checked Promote checkbox
):
    """
    Create a FoodCard and optionally post to Foodie Feed.
    Called after analyze or for manual card creation.
    """
    db = request.app.state.db
    
    card_id = f"fc_{uuid.uuid4().hex[:12]}"
    
    # Parse hashtags
    hashtag_list = []
    if hashtags:
        hashtag_list = [h.strip() for h in hashtags.split(',') if h.strip()]
    if not hashtag_list:
        hashtag_list = ["#FoodQuest"]
    
    # Get user from session
    user_id = None
    session_token = request.cookies.get("session_token")
    if session_token:
        session = await db.sessions.find_one({"token": session_token})
        if session:
            user_id = session.get("user_id")
    
    created_at = datetime.now(timezone.utc)
    
    card_data = {
        "card_id": card_id,
        "dish_name": dish_name,
        "description": description or "",
        "cuisine": cuisine or "Various",
        "venue_name": venue_name,
        "location": location,
        "vibe": vibe or "Casual",
        "hashtags": hashtag_list,
        "image_url": image_url,
        "image_source": "user",
        "user_id": user_id,
        "is_promoted": is_promoted == "true",
        "verification_status": "AI Validated" if user_id else "Pending",
        "created_at": created_at,
        "likes": 0,
        "saves": 0,
        "comments": 0,
    }
    
    # Save to database
    try:
        await db.foodcards.insert_one(card_data)
    except Exception as e:
        logger.error(f"Failed to save foodcard: {e}")
    
    # Return response without MongoDB _id and with serializable datetime
    response_card = {
        "card_id": card_id,
        "dish_name": dish_name,
        "description": description or "",
        "cuisine": cuisine or "Various",
        "venue_name": venue_name,
        "location": location,
        "vibe": vibe or "Casual",
        "hashtags": hashtag_list,
        "image_url": image_url,
        "user_id": user_id,
        "verification_status": "AI Validated" if user_id else "Pending",
        "created_at": created_at.isoformat(),
        "likes": 0,
        "saves": 0,
        "comments": 0,
    }
    
    return {
        "success": True,
        "card_id": card_id,
        "message": "FoodCard created successfully",
        "card": response_card
    }


@router.get("/my-cards")
async def get_my_foodcards(request: Request):
    """Get user's created FoodCards."""
    db = request.app.state.db
    
    session_token = request.cookies.get("session_token")
    if not session_token:
        return {"cards": [], "error": "Not authenticated"}
    
    session = await db.sessions.find_one({"token": session_token})
    if not session:
        return {"cards": [], "error": "Invalid session"}
    
    user_id = session.get("user_id")
    
    cards = await db.foodcards.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(50).to_list(length=50)
    
    return {"cards": cards}


@router.post("/{post_id}/repost")
async def repost_foodcard(post_id: str, request: Request):
    """Repost an existing FoodCard to your feed."""
    from routes.auth import get_user_from_request
    
    user = await get_user_from_request(request)
    db = request.app.state.db
    
    # Find the original post
    original = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    if not original:
        # Try foodcards collection
        original = await db.foodcards.find_one({"card_id": post_id}, {"_id": 0})
        if not original:
            return {"error": "Post not found", "success": False}
    
    # Check if already reposted by this user
    existing_repost = await db.reposts.find_one({
        "user_id": user["user_id"],
        "original_post_id": post_id
    }, {"_id": 0})
    
    if existing_repost:
        return {"success": True, "already_reposted": True, "message": "Already reposted"}
    
    # Create repost record
    repost_id = f"rp_{uuid.uuid4().hex[:12]}"
    repost_doc = {
        "repost_id": repost_id,
        "user_id": user["user_id"],
        "user_name": user.get("name", "Anonymous"),
        "original_post_id": post_id,
        "original_user_id": original.get("user_id"),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    
    await db.reposts.insert_one(repost_doc)
    
    # Increment repost count on original
    if original.get("post_id"):
        await db.posts.update_one(
            {"post_id": post_id},
            {"$inc": {"repost_count": 1}}
        )
    else:
        await db.foodcards.update_one(
            {"card_id": post_id},
            {"$inc": {"repost_count": 1}}
        )
    
    # Notify original author
    try:
        from routes.notifications import create_notification
        await create_notification(
            db, 
            original.get("user_id"), 
            "repost",
            user.get("name", "Someone"),
            f"{user.get('name', 'Someone')} reposted your FoodCard",
            f"/post/{post_id}"
        )
    except Exception:
        pass
    
    return {
        "success": True, 
        "repost_id": repost_id,
        "message": "Reposted successfully"
    }


@router.delete("/{post_id}/repost")
async def remove_repost(post_id: str, request: Request):
    """Remove a repost."""
    from routes.auth import get_user_from_request
    
    user = await get_user_from_request(request)
    db = request.app.state.db
    
    result = await db.reposts.delete_one({
        "user_id": user["user_id"],
        "original_post_id": post_id
    })
    
    if result.deleted_count > 0:
        # Decrement repost count
        await db.posts.update_one(
            {"post_id": post_id},
            {"$inc": {"repost_count": -1}}
        )
        await db.foodcards.update_one(
            {"card_id": post_id},
            {"$inc": {"repost_count": -1}}
        )
    
    return {"success": True, "removed": result.deleted_count > 0}


@router.get("/{post_id}/repost-status")
async def get_repost_status(post_id: str, request: Request):
    """Check if current user has reposted this post."""
    from routes.auth import get_user_from_request
    
    try:
        user = await get_user_from_request(request)
        db = request.app.state.db
        
        existing = await db.reposts.find_one({
            "user_id": user["user_id"],
            "original_post_id": post_id
        }, {"_id": 0})
        
        return {"reposted": existing is not None}
    except Exception:
        return {"reposted": False}


@router.get("/trending/reposts")
async def get_trending_reposts(request: Request, limit: int = 10):
    """
    Get trending reposts - most reposted FoodCards in the network.
    Returns posts sorted by repost count with user info.
    """
    db = request.app.state.db
    
    try:
        # Aggregate to find most reposted posts
        pipeline = [
            {
                "$group": {
                    "_id": "$original_post_id",
                    "repost_count": {"$sum": 1},
                    "reposters": {"$push": {
                        "user_id": "$user_id",
                        "user_name": "$user_name",
                        "created_at": "$created_at"
                    }},
                    "latest_repost": {"$max": "$created_at"}
                }
            },
            {"$match": {"repost_count": {"$gte": 1}}},
            {"$sort": {"repost_count": -1, "latest_repost": -1}},
            {"$limit": limit}
        ]
        
        trending = await db.reposts.aggregate(pipeline).to_list(length=limit)
        
        if not trending:
            # Return mock trending data if no reposts exist yet
            return {
                "trending": [],
                "total_reposts": 0,
                "message": "No trending reposts yet. Be the first to repost a FoodCard!"
            }
        
        # Get the actual post details
        post_ids = [t["_id"] for t in trending]
        
        # Try posts collection first
        posts = await db.posts.find(
            {"post_id": {"$in": post_ids}},
            {"_id": 0}
        ).to_list(length=limit)
        posts_map = {p["post_id"]: p for p in posts}
        
        # Also check foodcards collection
        foodcards = await db.foodcards.find(
            {"card_id": {"$in": post_ids}},
            {"_id": 0}
        ).to_list(length=limit)
        cards_map = {c["card_id"]: c for c in foodcards}
        
        # Build response
        result = []
        for t in trending:
            post_id = t["_id"]
            post_data = posts_map.get(post_id) or cards_map.get(post_id)
            
            if post_data:
                result.append({
                    "post_id": post_id,
                    "repost_count": t["repost_count"],
                    "latest_repost": t["latest_repost"],
                    "reposters": t["reposters"][:5],  # Top 5 reposters
                    "post": {
                        "image_url": post_data.get("image_url"),
                        "caption": post_data.get("caption") or post_data.get("description", ""),
                        "dish_name": post_data.get("dish_name") or post_data.get("name", ""),
                        "venue_name": post_data.get("venue_name"),
                        "cuisine": post_data.get("cuisine"),
                        "user_id": post_data.get("user_id"),
                        "user_name": post_data.get("user_name"),
                        "user_avatar": post_data.get("user_avatar"),
                        "created_at": post_data.get("created_at")
                    }
                })
        
        return {
            "trending": result,
            "total_reposts": sum(t["repost_count"] for t in trending)
        }
        
    except Exception as e:
        logger.error(f"Trending reposts error: {e}")
        return {
            "trending": [],
            "total_reposts": 0,
            "error": "Could not fetch trending reposts"
        }


@router.get("/network/activity")
async def get_network_activity(request: Request, limit: int = 20):
    """
    Get recent activity in your network - reposts from people you follow.
    """
    from routes.auth import get_user_from_request
    
    try:
        user = await get_user_from_request(request)
        db = request.app.state.db
        
        # Get list of people user follows
        following_docs = await db.follows.find(
            {"follower_id": user["user_id"]},
            {"_id": 0, "following_id": 1}
        ).to_list(length=500)
        
        following_ids = [d["following_id"] for d in following_docs]
        
        if not following_ids:
            return {
                "activity": [],
                "message": "Follow foodies to see their repost activity!"
            }
        
        # Get recent reposts from followed users
        reposts = await db.reposts.find(
            {"user_id": {"$in": following_ids}},
            {"_id": 0}
        ).sort("created_at", -1).limit(limit).to_list(length=limit)
        
        # Get post details
        post_ids = list(set(r["original_post_id"] for r in reposts))
        posts = await db.posts.find(
            {"post_id": {"$in": post_ids}},
            {"_id": 0}
        ).to_list(length=limit)
        posts_map = {p["post_id"]: p for p in posts}
        
        # Build activity feed
        activity = []
        for r in reposts:
            post = posts_map.get(r["original_post_id"], {})
            activity.append({
                "type": "repost",
                "user_id": r["user_id"],
                "user_name": r["user_name"],
                "created_at": r["created_at"],
                "post": {
                    "post_id": r["original_post_id"],
                    "image_url": post.get("image_url"),
                    "caption": post.get("caption", ""),
                    "user_name": post.get("user_name"),
                }
            })
        
        return {"activity": activity}
        
    except Exception as e:
        logger.error(f"Network activity error: {e}")
        return {"activity": [], "error": "Not authenticated or could not fetch activity"}
