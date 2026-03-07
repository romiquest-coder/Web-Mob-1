"""
Full-text Search — Search across posts, venues, hashtags, foodcards
Endpoint: GET /api/search?q=sushi&type=all
"""
from fastapi import APIRouter, Request, Query
from typing import Optional

router = APIRouter()


@router.get("")
async def fulltext_search(
    request: Request,
    q: str = Query(..., min_length=1),
    type: str = Query("all", regex="^(all|posts|venues|foodcards|users|communities)$"),
    limit: int = Query(20, le=50),
):
    db = request.app.state.db
    query_regex = {"$regex": q, "$options": "i"}
    results = {"query": q, "type": type, "posts": [], "venues": [], "foodcards": [], "users": [], "communities": []}

    if type in ("all", "posts"):
        posts = await db.posts.find(
            {"$or": [{"caption": query_regex}, {"tags": query_regex}, {"venue_name": query_regex}, {"cuisine": query_regex}]},
            {"_id": 0}
        ).sort("created_at", -1).limit(limit).to_list(limit)
        results["posts"] = posts

    if type in ("all", "foodcards"):
        cards = await db.food_cards.find(
            {"$or": [{"dish_name": query_regex}, {"description": query_regex}, {"cuisine": query_regex}, {"venue_name": query_regex}, {"hashtags": query_regex}]},
            {"_id": 0}
        ).sort("created_at", -1).limit(limit).to_list(limit)
        results["foodcards"] = cards

    if type in ("all", "users"):
        users = await db.users.find(
            {"$or": [{"name": query_regex}, {"username": query_regex}, {"bio": query_regex}]},
            {"_id": 0, "password_hash": 0}
        ).limit(limit).to_list(limit)
        results["users"] = users

    if type in ("all", "communities"):
        comms = await db.communities.find(
            {"$or": [{"name": query_regex}, {"description": query_regex}, {"category": query_regex}]},
            {"_id": 0, "members": 0}
        ).limit(limit).to_list(limit)
        results["communities"] = comms

    total = sum(len(v) for v in results.values() if isinstance(v, list))
    results["total"] = total
    return results
