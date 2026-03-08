from fastapi import FastAPI, APIRouter
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from pathlib import Path
import os

# Load .env BEFORE importing any route modules so that module-level
# os.environ.get() calls in routes (e.g. VAPID keys, Instagram App ID)
# pick up the values from .env correctly.
_ROOT_DIR = Path(__file__).parent
load_dotenv(_ROOT_DIR / '.env')

from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import logging
from pydantic import BaseModel, Field, ConfigDict
from typing import List
import uuid
from datetime import datetime, timezone
from routes.recommendations import router as recommendations_router
from routes.chat import router as chat_router
from routes.auth import router as auth_router
from routes.foodlist import router as foodlist_router
from routes.home_feed import router as home_feed_router
from routes.activity import router as activity_router
from routes.restaurants import router as restaurants_router
from routes.posts import router as posts_router
from routes.comments import router as comments_router
from routes.business import router as business_router
from routes.business_content import router as business_content_router
from routes.social import router as social_router
from routes.push_notifications import router as push_router
from routes.instagram import router as instagram_router
from routes.notifications import router as notifications_router
from routes.reviews import router as reviews_router
from routes.search_ai import router as search_router
from routes.analytics import router as analytics_router
from routes.points import router as points_router
from routes.stories import router as stories_router
from routes.addresses import router as addresses_router
from routes.smart_search import router as smart_search_router
from routes.foodcard import router as foodcard_router
from routes.media import router as media_router
from routes.places import router as places_router
from routes.websocket import router as websocket_router
from routes.location import router as location_router
from routes.venue_feed import router as venue_feed_router
from routes.recipes import router as recipes_router
from routes.quests import router as quests_router
from routes.polls import router as polls_router
from routes.dm import router as dm_router
from routes.reactions import router as reactions_router
from routes.communities import router as communities_router
from routes.challenges import router as challenges_router
from routes.referrals import router as referrals_router
from routes.search_fulltext import router as search_fulltext_router
from routes.spaces import router as spaces_router
from routes.reports import router as reports_router
from routes.claiming import router as claiming_router
from routes.friend_groups import router as friend_groups_router
from routes.discover_feed import router as discover_feed_router
from routes.surprise_me import router as surprise_me_router


ROOT_DIR = _ROOT_DIR  # already defined and dotenv loaded above

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()
app.state.db = db

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


@api_router.get("/health")
async def health_check():
    """Health check endpoint for monitoring."""
    try:
        await db.command("ping")
        db_status = "connected"
    except Exception:
        db_status = "disconnected"
    return {"status": "ok", "database": db_status, "version": "2.0.0"}


# Define Models
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")  # Ignore MongoDB's _id field
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str

# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Hello World"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    
    # Convert to dict and serialize datetime to ISO string for MongoDB
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    _ = await db.status_checks.insert_one(doc)
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    # Exclude MongoDB's _id field from the query results
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    
    # Convert ISO string timestamps back to datetime objects
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])
    
    return status_checks

# Include the router in the main app
app.include_router(api_router)
app.include_router(recommendations_router, prefix="/api")
app.include_router(chat_router, prefix="/api")
app.include_router(auth_router, prefix="/api")
app.include_router(foodlist_router, prefix="/api")
app.include_router(home_feed_router, prefix="/api")
app.include_router(activity_router, prefix="/api")
app.include_router(restaurants_router, prefix="/api")
app.include_router(posts_router, prefix="/api")
app.include_router(comments_router, prefix="/api")
app.include_router(business_router, prefix="/api")
app.include_router(business_content_router, prefix="/api")
app.include_router(social_router, prefix="/api")
app.include_router(push_router, prefix="/api")
app.include_router(instagram_router, prefix="/api")
app.include_router(notifications_router, prefix="/api")
app.include_router(reviews_router, prefix="/api")
app.include_router(search_router, prefix="/api")
app.include_router(analytics_router, prefix="/api")
app.include_router(points_router, prefix="/api")
app.include_router(stories_router, prefix="/api")
app.include_router(addresses_router, prefix="/api")
app.include_router(smart_search_router, prefix="/api")
app.include_router(foodcard_router, prefix="/api")
app.include_router(media_router, prefix="/api")
app.include_router(places_router, prefix="/api")
# WebSocket routes (no /api prefix - direct mount)
app.include_router(websocket_router, prefix="/api")
# Location API routes (Uber-style autocomplete)
app.include_router(location_router, prefix="/api")
# Venue feed routes (unified timeline)
app.include_router(venue_feed_router, prefix="/api")
app.include_router(recipes_router, prefix="/api/recipes")
app.include_router(quests_router, prefix="/api/quests")
app.include_router(polls_router, prefix="/api/polls")
app.include_router(dm_router, prefix="/api/dm")
app.include_router(reactions_router, prefix="/api/reactions")
app.include_router(communities_router, prefix="/api/communities")
app.include_router(challenges_router, prefix="/api/challenges")
app.include_router(referrals_router, prefix="/api/referrals")
app.include_router(search_fulltext_router, prefix="/api/search")
app.include_router(spaces_router, prefix="/api/spaces")
app.include_router(reports_router, prefix="/api/reports")
app.include_router(claiming_router, prefix="/api/claiming")
app.include_router(friend_groups_router, prefix="/api/groups")
app.include_router(discover_feed_router, prefix="/api/discover-feed")
app.include_router(surprise_me_router, prefix="/api/surprise-me")

# Serve uploaded media files
from pathlib import Path as _Path
_uploads_dir = _Path(__file__).parent / "uploads"
_uploads_dir.mkdir(exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(_uploads_dir)), name="uploads")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()


@app.on_event("startup")
async def create_indexes():
    """Create MongoDB indexes for 1K+ user scale."""
    db = app.state.db
    try:
        # Drop legacy TTL index with null expireAfterSeconds if it exists
        try:
            post_indexes = await db.posts.index_information()
            if "created_at_1" in post_indexes:
                await db.posts.drop_index("created_at_1")
        except Exception:
            pass

        await db.users.create_index("email", unique=True)
        await db.users.create_index("user_id", unique=True)
        await db.posts.create_index([("user_id", 1), ("created_at", -1)])
        await db.posts.create_index([("created_at", -1)])
        await db.posts.create_index("post_id", unique=True)
        await db.foodlist.create_index("user_id")
        await db.user_sessions.create_index("session_token", unique=True)
        await db.user_sessions.create_index("user_id")
        await db.user_sessions.create_index("expires_at", expireAfterSeconds=0)
        await db.followers.create_index([("follower_id", 1), ("following_id", 1)], unique=True)
        await db.followers.create_index("following_id")
        await db.reactions.create_index([("post_id", 1), ("user_id", 1)])
        await db.communities.create_index("slug", unique=True, sparse=True)
        await db.quests.create_index([("user_id", 1), ("date", -1)])
        logging.getLogger(__name__).info("MongoDB indexes created/verified")
    except Exception as e:
        logging.getLogger(__name__).warning(f"Index creation warning (non-fatal): {e}")