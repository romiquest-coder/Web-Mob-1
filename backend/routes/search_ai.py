from fastapi import APIRouter, Request
from pydantic import BaseModel
from typing import Optional
import uuid, json, os, random, logging
from emergentintegrations.llm.chat import LlmChat, UserMessage
from routes.recommendations import CUISINE_IMAGES, DEFAULT_IMAGES, clean_json_response, get_image
import cache as cache_svc

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/search")


class SearchRequest(BaseModel):
    query: str
    location: Optional[str] = "your city"
    limit: Optional[int] = 8


@router.post("/ai")
async def ai_search(req: SearchRequest, request: Request):
    """Natural language food search — understands 'spicy vegan ramen under $20 near Shinjuku'."""
    query = req.query.strip()
    location = req.location or "your city"

    ck = cache_svc.cache_key("recommendations", f"search:{location}", {"q": query[:80]})
    cached = cache_svc.get("recommendations", ck)
    if cached:
        return cached

    session_id = str(uuid.uuid4())
    system_prompt = (
        "You are FoodQuest AI search. Parse the user's food search query and return ONLY valid JSON. "
        "No markdown fences, no extra text. "
        'Format: {"results": [...], "interpreted_as": string, "suggestions": [string]} '
        "Each result: {type ('dish'|'restaurant'|'event'|'deal'), name, description (1 sentence), "
        "cuisine, location (area/suburb), price (number), rating (4.0-5.0), tags: [string], "
        "match_reason (why this matches the query)}"
    )
    prompt = (
        f"Search query: '{query}'\nUser location: {location}\n\n"
        "Find the best matching food items, restaurants, events, or deals. "
        "interpreted_as: brief explanation of how you parsed the query. "
        "Return 6-8 diverse, high-quality results. "
        "suggestions: 3 related searches the user might try next."
    )

    api_key = os.environ.get("EMERGENT_LLM_KEY")
    chat = LlmChat(api_key=api_key, session_id=session_id, system_message=system_prompt).with_model("openai", "gpt-5.2")
    response_text = await chat.send_message(UserMessage(text=prompt))
    data = json.loads(clean_json_response(response_text))

    for r in data.get("results", []):
        r["image"] = get_image(cuisine=r.get("cuisine"))
        if not r.get("id"):
            r["id"] = f"s_{uuid.uuid4().hex[:8]}"

    cache_svc.set("recommendations", ck, data)
    return data
