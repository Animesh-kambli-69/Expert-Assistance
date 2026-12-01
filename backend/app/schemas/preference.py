from typing import Literal, Optional
from pydantic import BaseModel
from app.schemas.task import TaskPriority

ThemeMode = Literal["light", "dark", "system"]


class PreferencesOut(BaseModel):
    theme: ThemeMode = "system"
    compact_mode: bool = False
    default_task_priority: TaskPriority = "medium"
    daily_digest_enabled: bool = True


class PreferencesUpdate(BaseModel):
    theme: Optional[ThemeMode] = None
    compact_mode: Optional[bool] = None
    default_task_priority: Optional[TaskPriority] = None
    daily_digest_enabled: Optional[bool] = None
