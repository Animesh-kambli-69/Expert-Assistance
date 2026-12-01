from datetime import datetime, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status
from pymongo import ReturnDocument
from app.db.mongo import get_db
from app.dependencies import get_current_user
from app.schemas.event import EventCreate, EventOut, EventUpdate

router = APIRouter(prefix="/api/events", tags=["Events"])


def serialize_event(doc: dict) -> EventOut:
    return EventOut(
        id=str(doc["_id"]),
        title=doc["title"],
        description=doc.get("description"),
        starts_at=doc["starts_at"],
        ends_at=doc.get("ends_at"),
        location=doc.get("location"),
        owner_id=doc["owner_id"],
        created_at=doc["created_at"],
    )


def parse_object_id(raw_id: str) -> ObjectId:
    if not ObjectId.is_valid(raw_id):
        raise HTTPException(status_code=400, detail="Invalid resource ID format.")
    return ObjectId(raw_id)


@router.get("", response_model=list[EventOut])
async def list_events(current_user: dict = Depends(get_current_user)):
    db = get_db()
    cursor = db.events.find({"owner_id": current_user["id"]}).sort("starts_at", 1)
    docs = await cursor.to_list(length=200)
    return [serialize_event(d) for d in docs]


@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED)
async def create_event(
    payload: EventCreate, current_user: dict = Depends(get_current_user)
):
    db = get_db()
    now = datetime.now(timezone.utc)
    doc = {
        **payload.model_dump(),
        "owner_id": current_user["id"],
        "created_at": now,
    }
    result = await db.events.insert_one(doc)
    doc["_id"] = result.inserted_id
    return serialize_event(doc)


@router.get("/{event_id}", response_model=EventOut)
async def get_event(event_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    oid = parse_object_id(event_id)
    doc = await db.events.find_one({"_id": oid, "owner_id": current_user["id"]})
    if not doc:
        raise HTTPException(status_code=404, detail="Event not found.")
    return serialize_event(doc)


@router.patch("/{event_id}", response_model=EventOut)
async def update_event(
    event_id: str,
    payload: EventUpdate,
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    oid = parse_object_id(event_id)
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items()}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided for update.")

    doc = await db.events.find_one_and_update(
        {"_id": oid, "owner_id": current_user["id"]},
        {"$set": updates},
        return_document=ReturnDocument.AFTER,
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Event not found.")
    return serialize_event(doc)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(event_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    oid = parse_object_id(event_id)
    result = await db.events.delete_one({"_id": oid, "owner_id": current_user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Event not found.")
