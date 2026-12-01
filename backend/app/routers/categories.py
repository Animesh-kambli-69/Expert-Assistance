from datetime import datetime, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status
from pymongo import ReturnDocument
from app.db.mongo import get_db
from app.dependencies import get_current_user
from app.schemas.category import CategoryCreate, CategoryOut, CategoryUpdate

router = APIRouter(prefix="/api/categories", tags=["Categories"])


def serialize_category(doc: dict) -> CategoryOut:
    return CategoryOut(
        id=str(doc["_id"]),
        name=doc["name"],
        color=doc["color"],
        owner_id=doc["owner_id"],
        created_at=doc["created_at"],
    )


def parse_object_id(raw_id: str) -> ObjectId:
    if not ObjectId.is_valid(raw_id):
        raise HTTPException(status_code=400, detail="Invalid resource ID format.")
    return ObjectId(raw_id)


@router.get("", response_model=list[CategoryOut])
async def list_categories(current_user: dict = Depends(get_current_user)):
    db = get_db()
    cursor = db.categories.find({"owner_id": current_user["id"]}).sort(
        "created_at", -1
    )
    docs = await cursor.to_list(length=100)
    return [serialize_category(d) for d in docs]


@router.post("", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
async def create_category(
    payload: CategoryCreate, current_user: dict = Depends(get_current_user)
):
    db = get_db()
    now = datetime.now(timezone.utc)
    doc = {
        **payload.model_dump(),
        "owner_id": current_user["id"],
        "created_at": now,
    }
    result = await db.categories.insert_one(doc)
    doc["_id"] = result.inserted_id
    return serialize_category(doc)


@router.patch("/{category_id}", response_model=CategoryOut)
async def update_category(
    category_id: str,
    payload: CategoryUpdate,
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    oid = parse_object_id(category_id)
    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided for update.")

    doc = await db.categories.find_one_and_update(
        {"_id": oid, "owner_id": current_user["id"]},
        {"$set": updates},
        return_document=ReturnDocument.AFTER,
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Category not found.")
    return serialize_category(doc)


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_category(
    category_id: str, current_user: dict = Depends(get_current_user)
):
    db = get_db()
    oid = parse_object_id(category_id)
    result = await db.categories.delete_one(
        {"_id": oid, "owner_id": current_user["id"]}
    )
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Category not found.")
