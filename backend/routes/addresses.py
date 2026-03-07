from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
import uuid

from routes.auth import get_user_from_request

router = APIRouter(prefix="/addresses")


class AddressCreate(BaseModel):
    label: str
    display_name: str
    full_address: Optional[str] = ""
    lat: Optional[float] = None
    lng: Optional[float] = None
    notes: Optional[str] = ""


class AddressUpdate(BaseModel):
    label: Optional[str] = None
    display_name: Optional[str] = None
    full_address: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    notes: Optional[str] = None


@router.get("")
async def list_addresses(request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    addresses = await db.saved_addresses.find(
        {"user_id": user["user_id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    return {"addresses": addresses}


@router.post("")
async def create_address(req: AddressCreate, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    if not req.display_name.strip():
        raise HTTPException(status_code=400, detail="Display name required")
    label = req.label.strip() if req.label else "Custom"
    address_id = f"addr_{uuid.uuid4().hex[:10]}"
    doc = {
        "address_id": address_id,
        "user_id": user["user_id"],
        "label": label,
        "display_name": req.display_name.strip(),
        "full_address": (req.full_address or "").strip(),
        "lat": req.lat,
        "lng": req.lng,
        "notes": (req.notes or "").strip(),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.saved_addresses.insert_one(doc)
    return {"address": {k: v for k, v in doc.items() if k != "_id"}}


@router.put("/{address_id}")
async def update_address(address_id: str, req: AddressUpdate, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    existing = await db.saved_addresses.find_one(
        {"address_id": address_id, "user_id": user["user_id"]}, {"_id": 0}
    )
    if not existing:
        raise HTTPException(status_code=404, detail="Address not found")
    updates: dict = {"updated_at": datetime.now(timezone.utc).isoformat()}
    if req.label is not None:
        updates["label"] = req.label.strip()
    if req.display_name is not None:
        updates["display_name"] = req.display_name.strip()
    if req.full_address is not None:
        updates["full_address"] = req.full_address.strip()
    if req.lat is not None:
        updates["lat"] = req.lat
    if req.lng is not None:
        updates["lng"] = req.lng
    if req.notes is not None:
        updates["notes"] = req.notes.strip()
    await db.saved_addresses.update_one(
        {"address_id": address_id, "user_id": user["user_id"]}, {"$set": updates}
    )
    updated = await db.saved_addresses.find_one(
        {"address_id": address_id, "user_id": user["user_id"]}, {"_id": 0}
    )
    return {"address": updated}


@router.delete("/{address_id}")
async def delete_address(address_id: str, request: Request):
    user = await get_user_from_request(request)
    db = request.app.state.db
    res = await db.saved_addresses.delete_one(
        {"address_id": address_id, "user_id": user["user_id"]}
    )
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Address not found")
    return {"deleted": True}
