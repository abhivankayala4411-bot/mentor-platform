import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database.base import Base


class SessionDocument(Base):
    __tablename__ = "session_documents"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id = Column(UUID(as_uuid=True), ForeignKey("sessions.id"), unique=True, nullable=False, index=True)
    language = Column(String(50), nullable=False, default="javascript")
    document_content = Column(JSONB, nullable=True)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    session = relationship("Session")
