from fastapi import APIRouter, HTTPException, Response, Request
from pydantic import BaseModel
from typing import Optional
import uuid
import httpx
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext

router = APIRouter(prefix="/auth")
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def _generate_user_id():
    return f"user_{uuid.uuid4().hex[:12]}"


def _generate_token():
    return f"fq_{uuid.uuid4().hex}"


async def _create_session(db, user_id: str) -> str:
    token = _generate_token()
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": token,
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return token


def _set_cookie(response: Response, token: str):
    response.set_cookie(
        key="session_token",
        value=token,
        max_age=7 * 24 * 60 * 60,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
    )


async def get_user_from_request(request: Request):
    db = request.app.state.db
    token = request.cookies.get("session_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")
    expires_at = session.get("expires_at")
    if expires_at:
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at)
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at < datetime.now(timezone.utc):
            raise HTTPException(status_code=401, detail="Session expired")
    user = await db.users.find_one(
        {"user_id": session["user_id"]}, {"_id": 0, "password_hash": 0}
    )
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str


class LoginRequest(BaseModel):
    email: str
    password: str


class GoogleSessionRequest(BaseModel):
    session_id: str


@router.post("/register")
async def register(req: RegisterRequest, response: Response, request: Request):
    db = request.app.state.db
    existing = await db.users.find_one({"email": req.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = _generate_user_id()
    hashed = pwd_context.hash(req.password)
    name_slug = req.name.lower().replace(" ", "")
    await db.users.insert_one({
        "user_id": user_id,
        "email": req.email,
        "name": req.name,
        "password_hash": hashed,
        "auth_provider": "email",
        "picture": None,
        "bio": "Food enthusiast | Global foodie",
        "username": f"@{name_slug}{uuid.uuid4().hex[:4]}",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "posts": 0,
        "followers": 0,
        "following": 0,
    })
    token = await _create_session(db, user_id)
    _set_cookie(response, token)
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0, "password_hash": 0})

    # Award signup points
    try:
        from routes.points import award_points
        await award_points(db, user_id, 50, "signup", "Welcome to FoodQuest!")
    except Exception:
        pass

    return {"user": user, "session_token": token}


@router.post("/login")
async def login(req: LoginRequest, response: Response, request: Request):
    db = request.app.state.db
    user = await db.users.find_one({"email": req.email}, {"_id": 0})
    if not user or not user.get("password_hash"):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not pwd_context.verify(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = await _create_session(db, user["user_id"])
    _set_cookie(response, token)
    user_data = {k: v for k, v in user.items() if k != "password_hash"}
    return {"user": user_data, "session_token": token}


@router.post("/google/session")
async def google_session(req: GoogleSessionRequest, response: Response, request: Request):
    db = request.app.state.db
    async with httpx.AsyncClient() as client:
        resp = await client.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": req.session_id},
            timeout=10,
        )
    if resp.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid Google session")
    data = resp.json()
    email = data["email"]
    name = data["name"]
    picture = data.get("picture")
    session_token = data["session_token"]
    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"picture": picture, "name": name}},
        )
    else:
        user_id = _generate_user_id()
        name_slug = name.lower().replace(" ", "")
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "auth_provider": "google",
            "bio": "Food enthusiast | Global foodie",
            "username": f"@{name_slug}{uuid.uuid4().hex[:4]}",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "posts": 0,
            "followers": 0,
            "following": 0,
        })
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    _set_cookie(response, session_token)
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0, "password_hash": 0})
    # Award signup points for new Google OAuth users
    if not existing:
        try:
            from routes.points import award_points
            await award_points(db, user_id, 50, "signup", "Welcome to FoodQuest!")
        except Exception:
            pass
    return {"user": user, "session_token": session_token}


class UpdateProfileRequest(BaseModel):
    name: Optional[str] = None
    bio: Optional[str] = None
    username: Optional[str] = None


@router.put("/profile")
async def update_profile(req: UpdateProfileRequest, request: Request):
    """Update user's name, bio, or username."""
    user = await get_user_from_request(request)
    db = request.app.state.db

    updates: dict = {}
    if req.name and req.name.strip():
        updates["name"] = req.name.strip()
    if req.bio is not None:
        updates["bio"] = req.bio.strip()
    if req.username and req.username.strip():
        slug = req.username.strip().lstrip("@")
        updates["username"] = f"@{slug}"

    if not updates:
        return await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0, "password_hash": 0})

    await db.users.update_one({"user_id": user["user_id"]}, {"$set": updates})
    updated = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0, "password_hash": 0})
    return updated


class OnboardingRequest(BaseModel):
    cuisines: list = []
    vibes: list = []


@router.post("/onboarding")
async def save_onboarding(req: OnboardingRequest, request: Request):
    """Save user taste preferences from onboarding flow."""
    user = await get_user_from_request(request)
    db = request.app.state.db
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {
            "taste_preferences": {"cuisines": req.cuisines, "vibes": req.vibes},
            "onboarding_complete": True,
        }}
    )
    updated = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0, "password_hash": 0})
    return updated




@router.get("/me")
async def get_me(request: Request):
    return await get_user_from_request(request)


@router.post("/logout")
async def logout(request: Request, response: Response):
    db = request.app.state.db
    token = request.cookies.get("session_token")
    if token:
        await db.user_sessions.delete_many({"session_token": token})
    response.delete_cookie("session_token", path="/", samesite="none", secure=True)
    return {"message": "Logged out"}
