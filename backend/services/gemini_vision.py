"""
Gemini Vision Service - Enhanced multimodal food image analysis
Uses Gemini's vision capabilities for better dish identification, ingredients, and nutrition
"""
import os
import logging
import base64
import httpx
from typing import Optional, Dict, Any
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

logger = logging.getLogger(__name__)


class GeminiVisionService:
    """Enhanced food image analysis using Gemini multimodal capabilities."""
    
    def __init__(self):
        # Use Emergent LLM Key for Gemini
        self.api_key = os.environ.get("EMERGENT_LLM_KEY") or os.environ.get("GEMINI_API_KEY")
        if not self.api_key:
            logger.warning("No API key found for Gemini Vision")
    
    async def analyze_food_image(
        self,
        image_base64: Optional[str] = None,
        image_url: Optional[str] = None,
        additional_context: str = ""
    ) -> Dict[str, Any]:
        """
        Analyze a food image using Gemini's vision capabilities.
        Returns detailed dish info, ingredients, nutrition estimates, and more.
        """
        if not self.api_key:
            return {"error": "Gemini API not configured"}
        
        # If URL provided, fetch and convert to base64
        if image_url and not image_base64:
            try:
                async with httpx.AsyncClient(timeout=30.0) as client:
                    response = await client.get(image_url)
                    if response.status_code == 200:
                        image_base64 = base64.b64encode(response.content).decode('utf-8')
            except Exception as e:
                logger.error(f"Failed to fetch image from URL: {e}")
                return {"error": "Could not fetch image from URL"}
        
        if not image_base64:
            return {"error": "No image provided"}
        
        # System prompt for food analysis
        system_prompt = """You are a professional food analyst and nutritionist AI. Analyze the food image provided and return a detailed JSON response with the following structure:

{
  "dish_name": "Name of the dish",
  "cuisine": "Cuisine type (e.g., Italian, Japanese, Mexican)",
  "description": "Brief appetizing description (2-3 sentences)",
  "ingredients": ["list", "of", "visible", "ingredients"],
  "allergens": ["potential", "allergens"],
  "dietary_tags": ["vegan", "vegetarian", "gluten-free", etc if applicable],
  "estimated_nutrition": {
    "calories": number,
    "protein_g": number,
    "carbs_g": number,
    "fat_g": number,
    "fiber_g": number
  },
  "serving_size": "estimated serving size",
  "preparation_style": "grilled/fried/baked/raw/etc",
  "temperature": "hot/cold/room-temp",
  "presentation_quality": "casual/restaurant/fine-dining",
  "suggested_pairings": ["drinks or sides that go well"],
  "health_score": 1-10 (10 being healthiest),
  "confidence": 0.0-1.0
}

Be accurate with nutrition estimates based on visible portion size. If uncertain about any field, provide your best estimate with lower confidence."""

        try:
            # Initialize Gemini chat with vision
            chat = LlmChat(
                api_key=self.api_key,
                session_id=f"gemini_food_analysis_{os.urandom(8).hex()}",
                system_message=system_prompt
            ).with_model("gemini", "gemini-2.5-flash")
            
            # Create image content
            image_content = ImageContent(image_base64=image_base64)
            
            # Build prompt
            prompt = "Analyze this food image in detail. Return ONLY valid JSON, no markdown formatting."
            if additional_context:
                prompt += f"\n\nAdditional context: {additional_context}"
            
            # Send message with image
            response_text = await chat.send_message(
                UserMessage(text=prompt, file_contents=[image_content])
            )
            
            # Parse JSON response
            import json
            
            # Clean response (remove markdown if present)
            clean_text = response_text.strip()
            if clean_text.startswith("```"):
                lines = clean_text.split("\n")
                lines = lines[1:]  # Remove first ```json line
                end_idx = next((i for i, line in enumerate(lines) if line.strip() == "```"), len(lines))
                clean_text = "\n".join(lines[:end_idx])
            
            result = json.loads(clean_text)
            result["source"] = "gemini_vision"
            return result
            
        except json.JSONDecodeError as e:
            logger.error(f"Gemini response not valid JSON: {e}")
            return {
                "error": "Could not parse AI response",
                "raw_response": response_text[:500] if 'response_text' in dir() else None
            }
        except Exception as e:
            logger.error(f"Gemini vision analysis error: {e}")
            return {"error": str(e)}
    
    async def compare_dishes(
        self,
        image1_base64: str,
        image2_base64: str
    ) -> Dict[str, Any]:
        """Compare two food images - useful for before/after or comparing options."""
        if not self.api_key:
            return {"error": "Gemini API not configured"}
        
        try:
            chat = LlmChat(
                api_key=self.api_key,
                session_id=f"gemini_compare_{os.urandom(8).hex()}",
                system_message="You are a food comparison expert. Compare the two dishes shown."
            ).with_model("gemini", "gemini-2.5-flash")
            
            image1 = ImageContent(image_base64=image1_base64)
            image2 = ImageContent(image_base64=image2_base64)
            
            response = await chat.send_message(
                UserMessage(
                    text="Compare these two dishes. Which is healthier? Which looks more appetizing? Return JSON with: dish1_name, dish2_name, healthier_choice, more_appetizing, comparison_notes",
                    file_contents=[image1, image2]
                )
            )
            
            import json
            clean = response.strip()
            if clean.startswith("```"):
                lines = clean.split("\n")[1:]
                end = next((i for i, line in enumerate(lines) if line.strip() == "```"), len(lines))
                clean = "\n".join(lines[:end])
            
            return json.loads(clean)
            
        except Exception as e:
            logger.error(f"Dish comparison error: {e}")
            return {"error": str(e)}
    
    async def identify_restaurant_menu(
        self,
        menu_image_base64: str
    ) -> Dict[str, Any]:
        """Analyze a restaurant menu photo and extract dish names with prices."""
        if not self.api_key:
            return {"error": "Gemini API not configured"}
        
        try:
            chat = LlmChat(
                api_key=self.api_key,
                session_id=f"gemini_menu_{os.urandom(8).hex()}",
                system_message="You are a menu reader AI. Extract all dishes from the menu image."
            ).with_model("gemini", "gemini-2.5-flash")
            
            image = ImageContent(image_base64=menu_image_base64)
            
            response = await chat.send_message(
                UserMessage(
                    text="Extract all dishes from this menu. Return JSON: {restaurant_name, dishes: [{name, price, description, category}]}",
                    file_contents=[image]
                )
            )
            
            import json
            clean = response.strip()
            if clean.startswith("```"):
                lines = clean.split("\n")[1:]
                end = next((i for i, line in enumerate(lines) if line.strip() == "```"), len(lines))
                clean = "\n".join(lines[:end])
            
            return json.loads(clean)
            
        except Exception as e:
            logger.error(f"Menu analysis error: {e}")
            return {"error": str(e)}


# Singleton instance
_gemini_service: Optional[GeminiVisionService] = None


def get_gemini_service() -> GeminiVisionService:
    """Get or create Gemini service singleton."""
    global _gemini_service
    if _gemini_service is None:
        _gemini_service = GeminiVisionService()
    return _gemini_service
