import uuid
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Index
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database.base import Base


class Message(Base):
    __tablename__ = "messages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id = Column(UUID(as_uuid=True), ForeignKey("sessions.id"), nullable=False, index=True)
    sender_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    message = Column(Text, nullable=False)
    message_type = Column(String(50), nullable=False, default="text")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    session = relationship("Session")
    sender = relationship("User", back_populates="sent_messages", foreign_keys=[sender_id])

    @property
    def sender_name(self):
        return self.sender.name if self.sender else None

    @property
    def sender_role(self):
        return self.sender.role if self.sender else None
