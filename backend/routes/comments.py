from fastapi import APIRouter, Request, HTTPException, Query
from pydantic import BaseModel
from typing import Optional
import uuid
from datetime import datetime, timezone
from routes.auth import get_user_from_request

router = APIRouter(prefix="/comments")


async def _get_user_id(request: Request) -> Optional[str]:
    try:
        db = request.app.state.db
        token = request.cookies.get("session_token")
        if not token:
            auth = request.headers.get("Authorization", "")
            if auth.startswith("Bearer "):
                token = auth[7:]
        if not token:
            return None
        s = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
        return s.get("user_id") if s else None
    except Exception:
        return None


class CommentIn(BaseModel):
    text: str
    parent_id: Optional[str] = None   # for threaded replies


@router.post("/{post_id}")
async def add_comment(post_id: str, data: CommentIn, request: Request):
    user = await get_user_from_request(request)
    db   = request.app.state.db

    if len(data.text.strip()) < 1 or len(data.text) > 1000:
        raise HTTPException(status_code=400, detail="Comment must be 1-1000 characters")

    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0, "user_id": 1})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    comment_id = f"cmt_{uuid.uuid4().hex[:12]}"
    doc = {
        "comment_id":  comment_id,
        "post_id":     post_id,
        "user_id":     user["user_id"],
        "user_name":   user.get("name", "Foodie"),
        "user_avatar": user.get("picture"),
        "text":        data.text.strip(),
        "parent_id":   data.parent_id,
        "likes":       [],
        "created_at":  datetime.now(timezone.utc).isoformat(),
    }
    await db.comments.insert_one(doc)

    # Increment post comment count + notify author
    await db.posts.update_one({"post_id": post_id}, {"$inc": {"comments_count": 1}})
    try:
        if post.get("user_id") != user["user_id"]:
            from routes.notifications import create_notification
            await create_notification(
                db, post["user_id"], "comment", user.get("name", "Someone"),
                f"{user.get('name','Someone')} commented on your post", "/foodie"
            )
    except Exception:
        pass

    return {k: v for k, v in doc.items() if k != "_id"}


@router.get("/{post_id}")
async def get_comments(
    post_id: str,
    request: Request,
    limit:  int = Query(default=20, le=50),
    cursor: Optional[str] = None,
):
    db = request.app.state.db
    viewer_id = await _get_user_id(request)

    query: dict = {"post_id": post_id, "parent_id": None}   # top-level only
    if cursor:
        query["created_at"] = {"$lt": cursor}

    comments = await db.comments.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)

    # Fetch reply counts
    for c in comments:
        reply_count = await db.comments.count_documents({"parent_id": c["comment_id"]})
        c["reply_count"] = reply_count
        c["likes_count"] = len(c.get("likes", []))
        c["viewer_liked"] = viewer_id in c.get("likes", []) if viewer_id else False

    next_cursor = comments[-1]["created_at"] if len(comments) == limit else None
    total = await db.comments.count_documents({"post_id": post_id})
    return {"comments": comments, "total": total, "next_cursor": next_cursor}


@router.get("/{post_id}/replies/{comment_id}")
async def get_replies(post_id: str, comment_id: str, request: Request):
    db = request.app.state.db
    viewer_id = await _get_user_id(request)
    replies = await db.comments.find(
        {"post_id": post_id, "parent_id": comment_id}, {"_id": 0}
    ).sort("created_at", 1).to_list(50)
    for r in replies:
        r["likes_count"]  = len(r.get("likes", []))
        r["viewer_liked"] = viewer_id in r.get("likes", []) if viewer_id else False
    return {"replies": replies}


@router.post("/{post_id}/comments/{comment_id}/like")
async def like_comment(post_id: str, comment_id: str, request: Request):
    user_id = await _get_user_id(request)
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    db = request.app.state.db
    c = await db.comments.find_one({"comment_id": comment_id}, {"_id": 0, "likes": 1})
    if not c:
        raise HTTPException(status_code=404, detail="Comment not found")
    likes = c.get("likes", [])
    if user_id in likes:
        await db.comments.update_one({"comment_id": comment_id}, {"$pull": {"likes": user_id}})
        return {"liked": False, "count": len(likes) - 1}
    await db.comments.update_one({"comment_id": comment_id}, {"$push": {"likes": user_id}})
    return {"liked": True, "count": len(likes) + 1}


@router.delete("/{post_id}/comments/{comment_id}")
async def delete_comment(post_id: str, comment_id: str, request: Request):
    user = await get_user_from_request(request)
    db   = request.app.state.db
    c = await db.comments.find_one({"comment_id": comment_id}, {"_id": 0})
    if not c:
        raise HTTPException(status_code=404, detail="Comment not found")
    if c["user_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Not your comment")
    await db.comments.delete_one({"comment_id": comment_id})
    await db.posts.update_one({"post_id": post_id}, {"$inc": {"comments_count": -1}})
    return {"deleted": True}
