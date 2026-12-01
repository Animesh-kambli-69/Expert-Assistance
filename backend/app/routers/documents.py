from datetime import datetime, timezone
from pathlib import Path
import re
from uuid import uuid4
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from app.db.mongo import get_db
from app.dependencies import get_current_user
from app.schemas.document import DocumentOut
from app.services.storage_service import save_document_bytes

router = APIRouter(prefix="/api/documents", tags=["Documents"])

ALLOWED_EXTENSIONS = {".pdf", ".txt", ".md"}
ALLOWED_CONTENT_TYPES = {"application/pdf", "text/plain", "text/markdown"}
MAX_FILE_BYTES = 5 * 1024 * 1024  # 5 MB


def serialize_document(doc: dict) -> DocumentOut:
    return DocumentOut(
        id=str(doc["_id"]),
        filename=doc["filename"],
        content_type=doc["content_type"],
        size_bytes=doc["size_bytes"],
        storage_provider=doc["storage_provider"],
        storage_key=doc["storage_key"],
        status=doc["status"],
        owner_id=doc["owner_id"],
        created_at=doc["created_at"],
    )


def sanitize_filename(raw_name: str) -> str:
    base = Path(raw_name).name
    return re.sub(r"[^A-Za-z0-9._-]", "_", base)[:100] or "document"


@router.get("", response_model=list[DocumentOut])
async def list_documents(current_user: dict = Depends(get_current_user)):
    db = get_db()
    cursor = db.documents.find({"owner_id": current_user["id"]}).sort(
        "created_at", -1
    )
    docs = await cursor.to_list(length=100)
    return [serialize_document(d) for d in docs]


@router.post(
    "/upload", response_model=DocumentOut, status_code=status.HTTP_201_CREATED
)
async def upload_document(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing filename.")

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file extension. Allowed: .pdf, .txt, .md.",
        )

    content_type = (file.content_type or "").lower()
    if content_type and content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported MIME type. Allowed: application/pdf, text/plain, text/markdown.",
        )

    data = await file.read(MAX_FILE_BYTES + 1)
    if len(data) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(data) > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="File exceeds the 5 MB maximum upload size.",
        )

    owner_id = current_user["id"]
    safe_name = sanitize_filename(file.filename)
    stored_name = f"{uuid4().hex[:8]}_{safe_name}"
    storage_provider, storage_key = save_document_bytes(
        owner_id=owner_id, stored_name=stored_name, data=data
    )

    now = datetime.now(timezone.utc)
    doc = {
        "filename": Path(file.filename).name,
        "content_type": content_type or "text/plain",
        "size_bytes": len(data),
        "storage_provider": storage_provider,
        "storage_key": storage_key,
        "status": "uploaded",
        "owner_id": owner_id,
        "created_at": now,
    }

    db = get_db()
    result = await db.documents.insert_one(doc)
    doc["_id"] = result.inserted_id
    return serialize_document(doc)
