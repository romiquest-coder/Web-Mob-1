from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from typing import Optional
import uuid
from datetime import datetime, timezone
from routes.auth import get_user_from_request

router = APIRouter(prefix="/foodlist")


class FoodlistItemIn(BaseModel):
    name: str
    restaurant: str
    location: Optional[str] = ""
    image: Optional[str] = ""
    price: Optional[float] = 0
    vibe: Optional[str] = ""
    cuisine: Optional[str] = ""
    rating: Optional[float] = 0
    matchScore: Optional[int] = 0
    flavorCaption: Optional[str] = ""
    whyItFits: Optional[str] = ""
    source_mode: Optional[str] = ""
    is_recipe: Optional[bool] = False


class RemoveByDishRequest(BaseModel):
    name: str
    restaurant: str


@router.get("")
async def get_foodlist(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    items = await db.foodlist.find(
        {"user_id": user["user_id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return {"items": items}


@router.post("")
async def add_to_foodlist(item: FoodlistItemIn, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    existing = await db.foodlist.find_one({
        "user_id": user["user_id"],
        "name": item.name,
        "restaurant": item.restaurant,
    }, {"_id": 0})
    if existing:
        return {"item": existing, "already_exists": True}
    item_id = f"fl_{uuid.uuid4().hex[:12]}"
    doc = {
        "item_id": item_id,
        "user_id": user["user_id"],
        "created_at": datetime.now(timezone.utc).isoformat(),
        **item.model_dump(),
    }
    await db.foodlist.insert_one(doc)
    return {"item": {k: v for k, v in doc.items() if k not in ("_id",)}}


@router.post("/remove")
async def remove_from_foodlist(body: RemoveByDishRequest, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    result = await db.foodlist.delete_one({
        "user_id": user["user_id"],
        "name": body.name,
        "restaurant": body.restaurant,
    })
    return {"removed": result.deleted_count > 0}


@router.delete("/{item_id}")
async def delete_foodlist_item(item_id: str, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    result = await db.foodlist.delete_one({
        "item_id": item_id,
        "user_id": user["user_id"],
    })
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"message": "Removed"}



# ── Collections (Folders) ────────────────────────────────────────────────────

class CollectionIn(BaseModel):
    name: str
    icon: Optional[str] = ""


@router.post("/collections")
async def create_collection(body: CollectionIn, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    coll_id = f"coll_{uuid.uuid4().hex[:12]}"
    doc = {
        "collection_id": coll_id,
        "user_id": user["user_id"],
        "name": body.name.strip(),
        "icon": body.icon or "",
        "item_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.foodlist_collections.insert_one(doc)
    return {k: v for k, v in doc.items() if k != "_id"}


@router.get("/collections")
async def get_collections(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    colls = await db.foodlist_collections.find(
        {"user_id": user["user_id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    # Count items per collection
    for c in colls:
        count = await db.foodlist.count_documents({"user_id": user["user_id"], "collection_id": c["collection_id"]})
        c["item_count"] = count
    return {"collections": colls}


@router.delete("/collections/{collection_id}")
async def delete_collection(collection_id: str, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    result = await db.foodlist_collections.delete_one({"collection_id": collection_id, "user_id": user["user_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Collection not found")
    # Unset collection_id from items in this collection
    await db.foodlist.update_many(
        {"user_id": user["user_id"], "collection_id": collection_id},
        {"$unset": {"collection_id": ""}}
    )
    return {"deleted": True}


@router.put("/items/{item_id}/collection")
async def assign_to_collection(item_id: str, request: Request):
    """Assign a foodlist item to a collection. Body: {"collection_id": "coll_xxx"} or {"collection_id": null} to unassign."""
    user = await get_user_from_request(request)
    db = request.app.state.db
    import json
    body = await request.json()
    coll_id = body.get("collection_id")
    if coll_id:
        await db.foodlist.update_one(
            {"item_id": item_id, "user_id": user["user_id"]},
            {"$set": {"collection_id": coll_id}}
        )
    else:
        await db.foodlist.update_one(
            {"item_id": item_id, "user_id": user["user_id"]},
            {"$unset": {"collection_id": ""}}
        )
    item = await db.foodlist.find_one({"item_id": item_id, "user_id": user["user_id"]}, {"_id": 0})
    return {"item": item}
