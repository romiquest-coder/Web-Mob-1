from fastapi import APIRouter, Request, HTTPException
import uuid
from datetime import datetime, timezone
from routes.auth import get_user_from_request

router = APIRouter(prefix="/social")

# Verification criteria thresholds
VERIFICATION_CRITERIA = {
    "top_foodie": {
        "min_followers": 100,
        "min_posts": 20,
        "min_reviews": 10,
    },
    "pro_chef": {
        "min_followers": 500,
        "min_recipes": 30,
        "min_posts": 50,
    }
}


# ── Follow/Unfollow ──────────────────────────────────────────────────────────

@router.post("/follow/{target_user_id}")
async def follow_user(target_user_id: str, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db

    if target_user_id == user["user_id"]:
        raise HTTPException(status_code=400, detail="Cannot follow yourself")

    # Verify target user exists
    target = await db.users.find_one({"user_id": target_user_id}, {"_id": 0, "user_id": 1, "name": 1})
    if not target:
        raise HTTPException(status_code=404, detail="User not found")

    # Idempotent — skip if already following
    existing = await db.follows.find_one({
        "follower_id": user["user_id"],
        "following_id": target_user_id,
    }, {"_id": 0})
    if existing:
        return {"following": True, "already_followed": True}

    doc = {
        "follow_id": f"fol_{uuid.uuid4().hex[:12]}",
        "follower_id": user["user_id"],
        "following_id": target_user_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.follows.insert_one(doc)

    # Fire notification to target + award points
    try:
        from routes.notifications import create_notification
        from routes.points import award_points
        await create_notification(db, target_user_id, "follow", user.get("name", "Someone"),
                                   f"{user.get('name', 'Someone')} started following you", "/profile")
        await award_points(db, user["user_id"], 5, "follow", f"Followed {target.get('name', 'user')}")
    except Exception:
        pass

    return {"following": True}


@router.delete("/unfollow/{target_user_id}")
async def unfollow_user(target_user_id: str, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    await db.follows.delete_one({
        "follower_id": user["user_id"],
        "following_id": target_user_id,
    })
    return {"following": False}


# ── Read ─────────────────────────────────────────────────────────────────────

@router.get("/following-ids")
async def get_following_ids(request: Request):
    """Return list of user_ids the current user follows (used by feed filtering)."""
    user = await get_user_from_request(request)
    db = request.app.state.db
    docs = await db.follows.find(
        {"follower_id": user["user_id"]}, {"_id": 0, "following_id": 1}
    ).to_list(500)
    return {"following_ids": [d["following_id"] for d in docs]}


@router.get("/following")
async def get_following(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    docs = await db.follows.find(
        {"follower_id": user["user_id"]}, {"_id": 0, "following_id": 1}
    ).sort("created_at", -1).to_list(100)
    ids = [d["following_id"] for d in docs]
    users = await db.users.find(
        {"user_id": {"$in": ids}}, {"_id": 0, "user_id": 1, "name": 1, "picture": 1, "username": 1}
    ).to_list(100)
    return {"following": users, "count": len(users)}


@router.get("/followers")
async def get_followers(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    docs = await db.follows.find(
        {"following_id": user["user_id"]}, {"_id": 0, "follower_id": 1}
    ).sort("created_at", -1).to_list(100)
    ids = [d["follower_id"] for d in docs]
    users = await db.users.find(
        {"user_id": {"$in": ids}}, {"_id": 0, "user_id": 1, "name": 1, "picture": 1, "username": 1}
    ).to_list(100)
    return {"followers": users, "count": len(users)}


@router.get("/stats/{target_user_id}")
async def get_social_stats(target_user_id: str, request: Request):
    """Public stats for any user — also includes whether viewer is following."""
    db = request.app.state.db
    followers_count = await db.follows.count_documents({"following_id": target_user_id})
    following_count = await db.follows.count_documents({"follower_id": target_user_id})

    is_following = False
    try:
        viewer = await get_user_from_request(request)
        existing = await db.follows.find_one({
            "follower_id": viewer["user_id"],
            "following_id": target_user_id,
        }, {"_id": 0})
        is_following = existing is not None
    except Exception:
        pass  # unauthenticated viewer

    return {
        "followers_count": followers_count,
        "following_count": following_count,
        "is_following": is_following,
    }



# ── Discover Friends ─────────────────────────────────────────────────────────

@router.get("/discover")
async def discover_friends(request: Request, limit: int = 10):
    """Suggest users with similar foodlists (Jaccard similarity on cuisines)."""
    user = await get_user_from_request(request)
    db = request.app.state.db
    user_id = user["user_id"]

    # Get current user's top cuisines
    my_items = await db.foodlist.find({"user_id": user_id}, {"_id": 0, "cuisine": 1}).to_list(100)
    my_cuisines = set(i["cuisine"] for i in my_items if i.get("cuisine"))

    if not my_cuisines:
        return {"suggestions": [], "reason": "Save dishes to your Foodlist to discover food buddies!"}

    # Get users already followed
    following_docs = await db.follows.find({"follower_id": user_id}, {"_id": 0, "following_id": 1}).to_list(500)
    following_ids = {d["following_id"] for d in following_docs} | {user_id}

    # Find other users who have foodlist items with matching cuisines
    pipeline = [
        {"$match": {"cuisine": {"$in": list(my_cuisines)}, "user_id": {"$nin": list(following_ids)}}},
        {"$group": {"_id": "$user_id", "cuisines": {"$addToSet": "$cuisine"}, "saves": {"$sum": 1}}},
        {"$match": {"saves": {"$gte": 2}}},
        {"$limit": 50},
    ]
    candidates = await db.foodlist.aggregate(pipeline).to_list(50)

    # Compute Jaccard similarity
    scored = []
    for c in candidates:
        their_cuisines = set(c["cuisines"])
        intersection = len(my_cuisines & their_cuisines)
        union = len(my_cuisines | their_cuisines)
        score = intersection / union if union > 0 else 0
        if score > 0:
            scored.append({
                "user_id": c["_id"],
                "shared_cuisines": sorted(my_cuisines & their_cuisines),
                "shared_count": intersection,
                "total_saves": c["saves"],
                "similarity": round(score, 2),
            })

    scored.sort(key=lambda x: x["similarity"], reverse=True)
    top = scored[:limit]

    # Enrich with user info
    user_ids = [s["user_id"] for s in top]
    users_docs = await db.users.find(
        {"user_id": {"$in": user_ids}},
        {"_id": 0, "user_id": 1, "name": 1, "username": 1, "picture": 1, "bio": 1},
    ).to_list(limit)
    users_map = {u["user_id"]: u for u in users_docs}

    suggestions = []
    for s in top:
        uinfo = users_map.get(s["user_id"], {})
        suggestions.append({
            **s,
            "name": uinfo.get("name", "Foodie"),
            "username": uinfo.get("username", ""),
            "picture": uinfo.get("picture"),
            "bio": uinfo.get("bio", ""),
        })

    return {"suggestions": suggestions, "my_cuisines": sorted(my_cuisines)}


# ── Verified Badges ──────────────────────────────────────────────────────────

async def check_auto_verification(db, user_id: str):
    """Check if user qualifies for automatic verification based on criteria."""
    user = await db.users.find_one({"user_id": user_id})
    if not user:
        return None
    
    # Skip if already verified
    if user.get("verified_badge"):
        return user.get("verified_badge")
    
    # Get user stats
    followers_count = await db.follows.count_documents({"following_id": user_id})
    posts_count = await db.posts.count_documents({"user_id": user_id})
    reviews_count = await db.reviews.count_documents({"user_id": user_id})
    recipes_count = await db.foodlist.count_documents({"user_id": user_id, "is_recipe": True})
    
    # Check Top Foodie criteria
    tf = VERIFICATION_CRITERIA["top_foodie"]
    if (followers_count >= tf["min_followers"] and
        posts_count >= tf["min_posts"] and
        reviews_count >= tf["min_reviews"]):
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {
                "verified_badge": "top_foodie",
                "verified_at": datetime.now(timezone.utc).isoformat(),
                "verified_reason": "auto_criteria"
            }}
        )
        return "top_foodie"
    
    # Check Pro Chef criteria
    pc = VERIFICATION_CRITERIA["pro_chef"]
    if (followers_count >= pc["min_followers"] and
        recipes_count >= pc["min_recipes"] and
        posts_count >= pc["min_posts"]):
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {
                "verified_badge": "pro_chef",
                "verified_at": datetime.now(timezone.utc).isoformat(),
                "verified_reason": "auto_criteria"
            }}
        )
        return "pro_chef"
    
    return None


@router.get("/verification-status/{user_id}")
async def get_verification_status(user_id: str, request: Request):
    """Get verification status and progress toward badges."""
    db = request.app.state.db
    
    user = await db.users.find_one(
        {"user_id": user_id},
        {"_id": 0, "verified_badge": 1, "verified_at": 1, "verified_reason": 1}
    )
    
    # Get current stats
    followers_count = await db.follows.count_documents({"following_id": user_id})
    posts_count = await db.posts.count_documents({"user_id": user_id})
    reviews_count = await db.reviews.count_documents({"user_id": user_id})
    recipes_count = await db.foodlist.count_documents({"user_id": user_id, "is_recipe": True})
    
    # Calculate progress toward badges
    tf = VERIFICATION_CRITERIA["top_foodie"]
    pc = VERIFICATION_CRITERIA["pro_chef"]
    
    return {
        "verified_badge": user.get("verified_badge") if user else None,
        "verified_at": user.get("verified_at") if user else None,
        "verified_reason": user.get("verified_reason") if user else None,
        "current_stats": {
            "followers": followers_count,
            "posts": posts_count,
            "reviews": reviews_count,
            "recipes": recipes_count,
        },
        "top_foodie_progress": {
            "followers": {"current": followers_count, "required": tf["min_followers"], "complete": followers_count >= tf["min_followers"]},
            "posts": {"current": posts_count, "required": tf["min_posts"], "complete": posts_count >= tf["min_posts"]},
            "reviews": {"current": reviews_count, "required": tf["min_reviews"], "complete": reviews_count >= tf["min_reviews"]},
        },
        "pro_chef_progress": {
            "followers": {"current": followers_count, "required": pc["min_followers"], "complete": followers_count >= pc["min_followers"]},
            "recipes": {"current": recipes_count, "required": pc["min_recipes"], "complete": recipes_count >= pc["min_recipes"]},
            "posts": {"current": posts_count, "required": pc["min_posts"], "complete": posts_count >= pc["min_posts"]},
        }
    }


@router.post("/verify/{user_id}")
async def manual_verify_user(user_id: str, request: Request, badge_type: str = "top_foodie", reason: str = None):
    """Manually verify a user (admin only)."""
    admin = await get_user_from_request(request)
    db = request.app.state.db
    
    # Check if requester is admin
    admin_doc = await db.users.find_one({"user_id": admin["user_id"]})
    if not admin_doc or not admin_doc.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    
    if badge_type not in ["pro_chef", "top_foodie"]:
        raise HTTPException(status_code=400, detail="Invalid badge type. Use 'pro_chef' or 'top_foodie'")
    
    result = await db.users.update_one(
        {"user_id": user_id},
        {"$set": {
            "verified_badge": badge_type,
            "verified_at": datetime.now(timezone.utc).isoformat(),
            "verified_by": admin["user_id"],
            "verified_reason": reason or "manual_approval"
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"success": True, "message": f"User verified as {badge_type}"}


@router.delete("/verify/{user_id}")
async def remove_verification(user_id: str, request: Request):
    """Remove verification from a user (admin only)."""
    admin = await get_user_from_request(request)
    db = request.app.state.db
    
    admin_doc = await db.users.find_one({"user_id": admin["user_id"]})
    if not admin_doc or not admin_doc.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    
    await db.users.update_one(
        {"user_id": user_id},
        {"$unset": {
            "verified_badge": "",
            "verified_at": "",
            "verified_by": "",
            "verified_reason": ""
        }}
    )
    
    return {"success": True, "message": "Verification removed"}
