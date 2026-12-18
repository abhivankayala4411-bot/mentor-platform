from sqlalchemy.orm import Session
from app.models.session import Session as SessionModel
from app.models.message import Message
from app.models.session_document import SessionDocument
from app.models.user import User
from app.schemas.session import SessionCreate, SessionOut
import uuid
from datetime import datetime


def create_session(db: Session, mentor_id: uuid.UUID, student_id: uuid.UUID, scheduled_at: datetime) -> SessionModel:
    """Create a new mentoring session with a unique room ID."""
    room_id = f"room-{uuid.uuid4()}"

    db_session = SessionModel(
        mentor_id=mentor_id,
        student_id=student_id,
        scheduled_at=scheduled_at,
        status="pending",
        room_id=room_id,
    )
    db.add(db_session)
    db.flush()

    # Create an empty session document for collaborative editing
    doc = SessionDocument(
        session_id=db_session.id,
        language="javascript",
        document_content=None,
    )
    db.add(doc)

    db.commit()
    db.refresh(db_session)
    return db_session


def get_session_by_room_id(db: Session, room_id: str) -> SessionModel:
    """Get a session by its unique room ID."""
    return db.query(SessionModel).filter(SessionModel.room_id == room_id).first()


def get_session_by_id(db: Session, session_id: uuid.UUID) -> SessionModel:
    """Get a session by its ID."""
    return db.query(SessionModel).filter(SessionModel.id == session_id).first()


def get_sessions_for_user(db: Session, user_id: uuid.UUID, role: str) -> list:
    """Get all sessions for a user (as mentor or student)."""
    if role == "mentor":
        return db.query(SessionModel).filter(SessionModel.mentor_id == user_id).all()
    else:
        return db.query(SessionModel).filter(SessionModel.student_id == user_id).all()


def get_pending_requests_for_mentor(db: Session, mentor_id: uuid.UUID) -> list:
    """Get all pending session requests for a mentor."""
    return (
        db.query(SessionModel)
        .filter(SessionModel.mentor_id == mentor_id, SessionModel.status == "pending")
        .all()
    )


def update_session_status(db: Session, session_id: uuid.UUID, status: str) -> SessionModel:
    """Update the status of a session (accept, reject, complete, cancel)."""
    session = db.query(SessionModel).filter(SessionModel.id == session_id).first()
    if not session:
        return None

    session.status = status
    db.commit()
    db.refresh(session)
    return session


def get_mentors(db: Session) -> list:
    """Get all users with mentor role who have mentor profiles."""
    return (
        db.query(User)
        .filter(User.role == "mentor")
        .all()
    )


def get_mentor_profile(db: Session, user_id: uuid.UUID):
    """Get mentor profile by user ID."""
    from app.models.mentor_profile import MentorProfile
    return db.query(MentorProfile).filter(MentorProfile.user_id == user_id).first()


def get_student_profile(db: Session, user_id: uuid.UUID):
    """Get student profile by user ID."""
    from app.models.student_profile import StudentProfile
    return db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()


def create_session_document(db: Session, session_id: uuid.UUID, language: str = "javascript") -> SessionDocument:
    """Create or get a session document for collaborative editing."""
    doc = db.query(SessionDocument).filter(SessionDocument.session_id == session_id).first()
    if doc:
        return doc

    doc = SessionDocument(
        session_id=session_id,
        language=language,
        document_content=None,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc


def update_session_document(db: Session, session_id: uuid.UUID, language: str, document_content: dict) -> SessionDocument:
    """Update session document content and language."""
    doc = db.query(SessionDocument).filter(SessionDocument.session_id == session_id).first()
    if not doc:
        doc = SessionDocument(
            session_id=session_id,
            language=language,
            document_content=document_content,
        )
        db.add(doc)
    else:
        doc.language = language
        doc.document_content = document_content

    db.commit()
    db.refresh(doc)
    return doc
