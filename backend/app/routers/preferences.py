from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from pymongo import ReturnDocument
from app.db.mongo import get_db
from app.dependencies import get_current_user
from app.schemas.preference import PreferencesOut, PreferencesUpdate

router = APIRouter(prefix="/api/preferences", tags=["Preferences"])


def serialize_preferences(doc: dict | None) -> PreferencesOut:
    if not doc:
        return PreferencesOut()
    return PreferencesOut(
        theme=doc.get("theme", "system"),
        compact_mode=doc.get("compact_mode", False),
        default_task_priority=doc.get("default_task_priority", "medium"),
        daily_digest_enabled=doc.get("daily_digest_enabled", True),
    )


@router.get("", response_model=PreferencesOut)
async def get_preferences(current_user: dict = Depends(get_current_user)):
    db = get_db()
    now = datetime.now(timezone.utc)
    doc = await db.preferences.find_one_and_update(
        {"owner_id": current_user["id"]},
        {
            "$setOnInsert": {
                "owner_id": current_user["id"],
                "theme": "system",
                "compact_mode": False,
                "default_task_priority": "medium",
                "daily_digest_enabled": True,
                "updated_at": now,
            }
        },
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return serialize_preferences(doc)


@router.patch("", response_model=PreferencesOut)
async def update_preferences(
    payload: PreferencesUpdate, current_user: dict = Depends(get_current_user)
):
    db = get_db()
    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided for update.")

    updates["updated_at"] = datetime.now(timezone.utc)
    doc = await db.preferences.find_one_and_update(
        {"owner_id": current_user["id"]},
        {
            "$set": updates,
            "$setOnInsert": {"owner_id": current_user["id"]},
        },
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return serialize_preferences(doc)
