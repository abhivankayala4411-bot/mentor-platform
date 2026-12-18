from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
import uuid


class UserBase(BaseModel):
    name: str
    email: EmailStr
    role: str


class UserCreate(UserBase):
    supabase_user_id: uuid.UUID


class UserOut(UserBase):
    id: uuid.UUID
    profile_image: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
