from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import uuid


class MessageBase(BaseModel):
    session_id: uuid.UUID
    sender_id: uuid.UUID
    message: str
    message_type: str = "text"


class MessageOut(MessageBase):
    id: uuid.UUID
    created_at: datetime
    sender_name: Optional[str] = None
    sender_role: Optional[str] = None

    class Config:
        from_attributes = True
