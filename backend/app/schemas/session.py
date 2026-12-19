
from pydantic import BaseModel
from typing import Any
from datetime import datetime
import uuid


class SessionCreate(BaseModel):
    mentor_id: uuid.UUID
    scheduled_at: datetime


class SessionOut(BaseModel):
    id: uuid.UUID
    mentor_id: uuid.UUID
    student_id: uuid.UUID
    scheduled_at: datetime
    status: str
    room_id: str
    created_at: datetime

    class Config:
        from_attributes = True


class SessionDocumentUpdate(BaseModel):
    language: str
    document_content: Any
