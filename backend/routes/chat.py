from fastapi import APIRouter, Request
from pydantic import BaseModel
from typing import Optional, Dict
import uuid
import os
import logging
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage

logger = logging.getLogger(__name__)
router = APIRouter()

_chat_sessions: Dict[str, LlmChat] = {}

SYSTEM_PROMPT = (
    "You are FoodQuest AI, a friendly and enthusiastic food concierge. "
    "You help users discover restaurants, dishes, recipes, and meal plans worldwide. "
    "Be conversational, warm, and specific — reference the user's actual city and local restaurants when known. "
    "Keep responses concise (2-4 sentences) unless the user asks for detail. "
    "End each response with a short engaging follow-up question."
)


class ChatRequest(BaseModel):
    session_id: Optional[str] = None
    message: str
    preferences: Optional[dict] = {}
    user_id: Optional[str] = None


@router.post("/chat")
async def chat_with_ai(req: ChatRequest, request: Request):
    session_id = req.session_id or str(uuid.uuid4())
    api_key = os.environ.get("EMERGENT_LLM_KEY")

    if session_id not in _chat_sessions:
        _chat_sessions[session_id] = LlmChat(
            api_key=api_key,
            session_id=session_id,
            system_message=SYSTEM_PROMPT,
        ).with_model("openai", "gpt-5.2")

    chat = _chat_sessions[session_id]

    message = req.message
    if req.preferences:
        context_parts = []
        if req.preferences.get("cuisine") and req.preferences["cuisine"] != "all":
            context_parts.append(f"cuisine preference: {req.preferences['cuisine']}")
        if req.preferences.get("vibe") and req.preferences["vibe"] != "all":
            context_parts.append(f"vibe: {req.preferences['vibe']}")
        if req.preferences.get("dietary") and req.preferences["dietary"] != "all":
            context_parts.append(f"dietary: {req.preferences['dietary']}")
        if context_parts:
            message = f"[Context — {', '.join(context_parts)}] {message}"

    ai_response = await chat.send_message(UserMessage(text=message))

    # Persist to MongoDB if app state has db
    try:
        if hasattr(request, "app") and hasattr(request.app, "state"):
            db = request.app.state.db
            now = datetime.now(timezone.utc).isoformat()
            await db.chat_history.insert_one({
                "session_id": session_id,
                "user_id": req.user_id,
                "user_message": req.message,
                "ai_response": ai_response,
                "timestamp": now,
            })
    except Exception as e:
        logger.warning(f"Chat history save failed: {e}")

    return {"response": ai_response, "session_id": session_id}
