from datetime import datetime
from typing import Literal
from pydantic import BaseModel

DocumentStatus = Literal["uploaded", "indexed"]


class DocumentOut(BaseModel):
    id: str
    filename: str
    content_type: str
    size_bytes: int
    storage_provider: str
    storage_key: str
    status: DocumentStatus
    owner_id: str
    created_at: datetime
