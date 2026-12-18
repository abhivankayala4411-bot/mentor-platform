from sqlalchemy.orm import Session
from app.models.message import Message
from app.models.session import Session as SessionModel
from app.models.user import User
from app.schemas.message import MessageBase
import uuid


def create_message(db: Session, session_id: uuid.UUID, sender_id: uuid.UUID, message: str, message_type: str = "text") -> Message:
    """Create a new chat message in a session."""
    db_message = Message(
        session_id=session_id,
        sender_id=sender_id,
        message=message,
        message_type=message_type,
    )
    db.add(db_message)
    db.commit()
    db.refresh(db_message)
    return db_message


def get_messages_for_session(db: Session, session_id: uuid.UUID, limit: int = 100) -> list:
    """Get all messages for a session, ordered by creation time."""
    return (
        db.query(Message)
        .filter(Message.session_id == session_id)
        .order_by(Message.created_at.asc())
        .limit(limit)
        .all()
    )


def verify_session_access(db: Session, session_id: uuid.UUID, user_id: uuid.UUID) -> bool:
    """Verify that a user is a participant in a session."""
    session = db.query(SessionModel).filter(SessionModel.id == session_id).first()
    if not session:
        return False
    return session.mentor_id == user_id or session.student_id == user_id
