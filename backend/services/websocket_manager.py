"""
WebSocket Connection Manager for Real-time Feed Updates
Handles live updates for: new posts, likes, comments, follows
"""
from fastapi import WebSocket
from typing import Dict, Set, List, Optional
import json
import logging
from datetime import datetime, timezone

logger = logging.getLogger(__name__)


class ConnectionManager:
    """Manages WebSocket connections for real-time updates"""
    
    def __init__(self):
        # Active connections by user_id (authenticated users)
        self.user_connections: Dict[str, Set[WebSocket]] = {}
        # Anonymous connections (for public feed)
        self.anonymous_connections: Set[WebSocket] = set()
        # Connections subscribed to specific feeds/rooms
        self.room_connections: Dict[str, Set[WebSocket]] = {}
    
    async def connect(self, websocket: WebSocket, user_id: Optional[str] = None):
        """Accept a new WebSocket connection"""
        await websocket.accept()
        
        if user_id:
            if user_id not in self.user_connections:
                self.user_connections[user_id] = set()
            self.user_connections[user_id].add(websocket)
            logger.info(f"WebSocket connected: user {user_id}")
        else:
            self.anonymous_connections.add(websocket)
            logger.info("WebSocket connected: anonymous")
    
    def disconnect(self, websocket: WebSocket, user_id: Optional[str] = None):
        """Remove a WebSocket connection"""
        if user_id and user_id in self.user_connections:
            self.user_connections[user_id].discard(websocket)
            if not self.user_connections[user_id]:
                del self.user_connections[user_id]
        
        self.anonymous_connections.discard(websocket)
        
        # Remove from all rooms
        for room_id in list(self.room_connections.keys()):
            self.room_connections[room_id].discard(websocket)
            if not self.room_connections[room_id]:
                del self.room_connections[room_id]
        
        logger.info(f"WebSocket disconnected: user {user_id or 'anonymous'}")
    
    def subscribe_to_room(self, websocket: WebSocket, room_id: str):
        """Subscribe a connection to a specific room (e.g., city feed)"""
        if room_id not in self.room_connections:
            self.room_connections[room_id] = set()
        self.room_connections[room_id].add(websocket)
    
    def unsubscribe_from_room(self, websocket: WebSocket, room_id: str):
        """Unsubscribe a connection from a room"""
        if room_id in self.room_connections:
            self.room_connections[room_id].discard(websocket)
    
    async def send_personal(self, user_id: str, message: dict):
        """Send a message to a specific user"""
        if user_id in self.user_connections:
            disconnected = set()
            for ws in self.user_connections[user_id]:
                try:
                    await ws.send_json(message)
                except Exception as e:
                    logger.error(f"Failed to send to user {user_id}: {e}")
                    disconnected.add(ws)
            
            # Clean up disconnected
            for ws in disconnected:
                self.disconnect(ws, user_id)
    
    async def broadcast_to_room(self, room_id: str, message: dict):
        """Broadcast a message to all connections in a room"""
        if room_id not in self.room_connections:
            return
        
        disconnected = set()
        for ws in self.room_connections[room_id]:
            try:
                await ws.send_json(message)
            except Exception as e:
                logger.error(f"Failed to broadcast to room {room_id}: {e}")
                disconnected.add(ws)
        
        # Clean up disconnected
        for ws in disconnected:
            self.room_connections[room_id].discard(ws)
    
    async def broadcast_all(self, message: dict, exclude_user: Optional[str] = None):
        """Broadcast a message to all connected clients"""
        disconnected_users = {}
        disconnected_anon = set()
        
        # Send to authenticated users
        for user_id, connections in self.user_connections.items():
            if user_id == exclude_user:
                continue
            for ws in connections:
                try:
                    await ws.send_json(message)
                except Exception:
                    if user_id not in disconnected_users:
                        disconnected_users[user_id] = set()
                    disconnected_users[user_id].add(ws)
        
        # Send to anonymous users
        for ws in self.anonymous_connections:
            try:
                await ws.send_json(message)
            except Exception:
                disconnected_anon.add(ws)
        
        # Clean up
        for user_id, websockets in disconnected_users.items():
            for ws in websockets:
                self.disconnect(ws, user_id)
        for ws in disconnected_anon:
            self.anonymous_connections.discard(ws)
    
    def get_connection_count(self) -> dict:
        """Get current connection statistics"""
        return {
            "authenticated_users": len(self.user_connections),
            "anonymous_connections": len(self.anonymous_connections),
            "total_connections": sum(len(c) for c in self.user_connections.values()) + len(self.anonymous_connections),
            "rooms": len(self.room_connections)
        }


# Global connection manager instance
manager = ConnectionManager()


# Event types for real-time updates
class WSEventType:
    NEW_POST = "new_post"
    POST_LIKED = "post_liked"
    POST_UNLIKED = "post_unliked"
    POST_COMMENTED = "post_commented"
    POST_SAVED = "post_saved"
    POST_DELETED = "post_deleted"
    USER_FOLLOWED = "user_followed"
    USER_UNFOLLOWED = "user_unfollowed"
    NEW_NOTIFICATION = "new_notification"
    TYPING = "typing"
    PRESENCE = "presence"


def create_ws_event(event_type: str, data: dict, sender_id: Optional[str] = None) -> dict:
    """Create a standardized WebSocket event"""
    return {
        "type": event_type,
        "data": data,
        "sender_id": sender_id,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
