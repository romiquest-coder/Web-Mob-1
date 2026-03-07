"""
Weekly Taste Report — AI-generated weekly summary of user's food activity
Endpoint: GET /api/reports/weekly
"""
import os
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Request, HTTPException
from routes.auth import get_user_from_request
from emergentintegrations.llm.chat import LlmChat, UserMessage

router = APIRouter()
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY", "")


@router.get("/weekly")
async def get_weekly_report(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    uid = user["user_id"]
    week_ago = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()

    # Gather activity data
    posts = await db.posts.find({"user_id": uid, "created_at": {"$gte": week_ago}}, {"_id": 0, "caption": 1, "cuisine": 1, "venue_name": 1}).to_list(50)
    reactions = await db.reactions.find({"user_id": uid, "created_at": {"$gte": week_ago}}, {"_id": 0}).to_list(50)
    quest_responses = await db.quest_responses.find({"user_id": uid, "created_at": {"$gte": week_ago}}, {"_id": 0}).to_list(20)
    streak = await db.user_streaks.find_one({"user_id": uid}, {"_id": 0})

    stats = {
        "posts_count": len(posts),
        "reactions_given": len(reactions),
        "quests_completed": len([q for q in quest_responses if q.get("action") == "verify"]),
        "cuisines": list(set(p.get("cuisine", "") for p in posts if p.get("cuisine"))),
        "venues": list(set(p.get("venue_name", "") for p in posts if p.get("venue_name"))),
        "current_streak": streak.get("current_streak", 0) if streak else 0,
        "badges": streak.get("badges", []) if streak else [],
    }

    # Generate AI summary
    summary = ""
    try:
        chat = LlmChat(api_key=EMERGENT_KEY, session_id=f"report_{os.urandom(4).hex()}")
        chat = chat.with_model("gemini", "gemini-2.5-flash")
        prompt = f"""Generate a fun, personalized weekly food report for a FoodQuest user:
Stats: {stats['posts_count']} posts, {stats['reactions_given']} reactions, {stats['quests_completed']} quests verified
Cuisines explored: {', '.join(stats['cuisines'][:5]) or 'None yet'}
Venues visited: {', '.join(stats['venues'][:5]) or 'None yet'}
Current streak: {stats['current_streak']} days
Keep it to 3-4 sentences, encouraging and fun. Include a food-related pun if possible."""
        result = await chat.send_message(UserMessage(content=prompt))
        summary = result.text.strip()
    except Exception:
        summary = f"This week you made {stats['posts_count']} posts and completed {stats['quests_completed']} quests. Keep exploring!"

    return {
        "week_ending": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "stats": stats,
        "summary": summary,
        "user_name": user.get("name", "Foodie"),
    }
