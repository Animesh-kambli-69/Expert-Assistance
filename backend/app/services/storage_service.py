from pathlib import Path
from app.core.config import settings


def save_document_bytes(owner_id: str, stored_name: str, data: bytes) -> tuple[str, str]:
    """Day 1 local disk storage adapter.

    Returns (storage_provider, storage_key). On Day 3 (Cloud Run), swap this
    implementation to upload to Google Cloud Storage without changing routers.
    """
    upload_dir = Path(settings.UPLOAD_DIR) / owner_id
    upload_dir.mkdir(parents=True, exist_ok=True)
    target_path = upload_dir / stored_name
    target_path.write_bytes(data)

    storage_key = f"{settings.UPLOAD_DIR}/{owner_id}/{stored_name}"
    return "local_disk", storage_key
