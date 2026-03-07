"""
WebSocket Routes for Real-time Feed Updates
"""
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from typing import Optional
import logging
import json

from services.websocket_manager import manager, WSEventType, create_ws_event

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/ws")


@router.websocket("/feed")
async def websocket_feed(
    websocket: WebSocket,
    token: Optional[str] = Query(None),
    city: Optional[str] = Query(None)
):
    """
    WebSocket endpoint for real-time feed updates.
    
    Query params:
    - token: Session token for authenticated users
    - city: City to subscribe to for local feed updates
    """
    user_id = None
    
    # Try to authenticate user from token
    if token:
        try:
            db = websocket.app.state.db
            session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
            if session:
                user_id = session.get("user_id")
        except Exception as e:
            logger.error(f"WebSocket auth error: {e}")
    
    # Accept connection
    await manager.connect(websocket, user_id)
    
    # Subscribe to city room if provided
    if city:
        manager.subscribe_to_room(websocket, f"city:{city}")
    
    try:
        # Send connection confirmation
        await websocket.send_json({
            "type": "connected",
            "data": {
                "user_id": user_id,
                "subscribed_city": city,
                "message": "Connected to real-time feed"
            }
        })
        
        # Listen for messages from client
        while True:
            data = await websocket.receive_text()
            
            try:
                message = json.loads(data)
                msg_type = message.get("type")
                
                # Handle different message types from client
                if msg_type == "ping":
                    await websocket.send_json({"type": "pong"})
                
                elif msg_type == "subscribe_city":
                    new_city = message.get("city")
                    if new_city:
                        # Unsubscribe from old city
                        if city:
                            manager.unsubscribe_from_room(websocket, f"city:{city}")
                        # Subscribe to new city
                        manager.subscribe_to_room(websocket, f"city:{new_city}")
                        await websocket.send_json({
                            "type": "subscribed",
                            "data": {"city": new_city}
                        })
                
                elif msg_type == "subscribe_post":
                    post_id = message.get("post_id")
                    if post_id:
                        manager.subscribe_to_room(websocket, f"post:{post_id}")
                
                elif msg_type == "unsubscribe_post":
                    post_id = message.get("post_id")
                    if post_id:
                        manager.unsubscribe_from_room(websocket, f"post:{post_id}")
                        
            except json.JSONDecodeError:
                logger.warning(f"Invalid JSON from WebSocket: {data[:100]}")
                
    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        manager.disconnect(websocket, user_id)


@router.get("/stats")
async def websocket_stats():
    """Get current WebSocket connection statistics"""
    return manager.get_connection_count()


# ═══════════════════════════════════════════════════════════════════════════════
# Helper functions to broadcast events from other routes
# ═══════════════════════════════════════════════════════════════════════════════

async def broadcast_new_post(post_data: dict, city: Optional[str] = None):
    """Broadcast a new post to all connected clients"""
    event = create_ws_event(WSEventType.NEW_POST, post_data, post_data.get("user_id"))
    
    if city:
        await manager.broadcast_to_room(f"city:{city}", event)
    else:
        await manager.broadcast_all(event, exclude_user=post_data.get("user_id"))


async def broadcast_post_like(post_id: str, user_id: str, liked: bool, new_count: int):
    """Broadcast a like/unlike event"""
    event = create_ws_event(
        WSEventType.POST_LIKED if liked else WSEventType.POST_UNLIKED,
        {"post_id": post_id, "likes_count": new_count, "liker_id": user_id},
        user_id
    )
    await manager.broadcast_to_room(f"post:{post_id}", event)
    await manager.broadcast_all(event)


async def broadcast_post_comment(post_id: str, comment_data: dict, new_count: int):
    """Broadcast a new comment event"""
    event = create_ws_event(
        WSEventType.POST_COMMENTED,
        {"post_id": post_id, "comment": comment_data, "comments_count": new_count},
        comment_data.get("user_id")
    )
    await manager.broadcast_to_room(f"post:{post_id}", event)


async def broadcast_follow_event(follower_id: str, following_id: str, followed: bool):
    """Broadcast a follow/unfollow event"""
    event = create_ws_event(
        WSEventType.USER_FOLLOWED if followed else WSEventType.USER_UNFOLLOWED,
        {"follower_id": follower_id, "following_id": following_id},
        follower_id
    )
    # Send to the person being followed
    await manager.send_personal(following_id, event)


async def send_notification(user_id: str, notification_data: dict):
    """Send a notification to a specific user"""
    event = create_ws_event(WSEventType.NEW_NOTIFICATION, notification_data)
    await manager.send_personal(user_id, event)
