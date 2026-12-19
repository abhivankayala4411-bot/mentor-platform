from fastapi import APIRouter, Depends, HTTPException, status, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session, joinedload
from app.core.security import get_current_user
from app.database.base import get_db, SessionLocal
from app.core.security import verify_supabase_token
from app.services.session_service import (
    create_session,
    get_session_by_room_id,
    get_session_by_id,
    get_sessions_for_user,
    get_pending_requests_for_mentor,
    update_session_status,
    create_session_document,
    update_session_document,
)
from app.models.session import Session as SessionModel
from app.models.user import User
from app.schemas.session import SessionCreate, SessionOut, SessionDocumentUpdate
import json
import uuid
from datetime import datetime
from typing import List

router = APIRouter()


def get_current_user_from_db(db: Session, current_user: dict) -> User:
    """Helper to get the local User object from the Supabase JWT payload."""
    supabase_user_id = current_user.get("sub")
    if not supabase_user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token: missing user ID",
        )

    try:
        supabase_user_id_uuid = uuid.UUID(supabase_user_id)
    except (ValueError, AttributeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token: malformed user ID",
        )

    user = db.query(User).filter(User.supabase_user_id == supabase_user_id_uuid).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found in local database. Please register first.",
        )

    return user


@router.post("", response_model=SessionOut)
def create_session_endpoint(
    session_data: SessionCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new session booking request."""
    student = get_current_user_from_db(db, current_user)
    if student.role != "student":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only students can create session booking requests",
        )
    if session_data.scheduled_at <= datetime.now(session_data.scheduled_at.tzinfo):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Session must be scheduled for a future date and time",
        )

    # Verify the mentor exists
    mentor = db.query(User).filter(
        User.id == session_data.mentor_id,
        User.role == "mentor",
    ).first()
    if not mentor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mentor not found",
        )

    db_session = create_session(
        db,
        mentor_id=session_data.mentor_id,
        student_id=student.id,
        scheduled_at=session_data.scheduled_at,
    )

    return db_session


@router.get("", response_model=List[SessionOut])
def list_sessions(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all sessions for the current user."""
    user = get_current_user_from_db(db, current_user)
    sessions = get_sessions_for_user(db, user.id, user.role)
    return sessions


@router.get("/{session_id}", response_model=SessionOut)
def get_session(
    session_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a specific session by ID."""
    try:
        session_uuid = uuid.UUID(session_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid session ID format",
        )

    user = get_current_user_from_db(db, current_user)

    session = get_session_by_id(db, session_uuid)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    # Verify the user is a participant
    if session.mentor_id != user.id and session.student_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this session",
        )

    return session


@router.get("/room/{room_id}", response_model=SessionOut)
def get_session_by_room(
    room_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a session by its room ID (used when joining a session room)."""
    session = get_session_by_room_id(db, room_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    user = get_current_user_from_db(db, current_user)
    if session.mentor_id != user.id and session.student_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this session",
        )

    return session


@router.get("/pending", response_model=List[SessionOut])
def get_pending_requests(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get all pending session requests for the current mentor."""
    user = get_current_user_from_db(db, current_user)

    if user.role != "mentor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only mentors can view pending requests",
        )

    requests = get_pending_requests_for_mentor(db, user.id)
    return requests


@router.post("/{session_id}/accept", response_model=SessionOut)
def accept_session(
    session_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Accept a pending session request (mentor only)."""
    try:
        session_uuid = uuid.UUID(session_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid session ID format",
        )

    user = get_current_user_from_db(db, current_user)

    session = get_session_by_id(db, session_uuid)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    if session.mentor_id != user.id or user.role != "mentor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the assigned mentor can accept this session",
        )

    if session.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Session is already {session.status}",
        )

    updated_session = update_session_status(db, session_uuid, "accepted")
    return updated_session


@router.post("/{session_id}/reject", response_model=SessionOut)
def reject_session(
    session_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Reject a pending session request (mentor only)."""
    try:
        session_uuid = uuid.UUID(session_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid session ID format",
        )

    user = get_current_user_from_db(db, current_user)

    session = get_session_by_id(db, session_uuid)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    if session.mentor_id != user.id or user.role != "mentor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the assigned mentor can reject this session",
        )

    if session.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Session is already {session.status}",
        )

    updated_session = update_session_status(db, session_uuid, "rejected")
    return updated_session


@router.get("/{session_id}/document")
def get_session_document_endpoint(
    session_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get session document content and language (session participants only)."""
    try:
        session_uuid = uuid.UUID(session_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid session ID format",
        )

    user = get_current_user_from_db(db, current_user)

    session = get_session_by_id(db, session_uuid)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    # Verify the user is a participant
    if session.mentor_id != user.id and session.student_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this session's document",
        )

    doc = db.query(__import__('app.models.session_document', fromlist=['SessionDocument']).SessionDocument).filter(
        __import__('app.models.session_document', fromlist=['SessionDocument']).SessionDocument.session_id == session_uuid
    ).first()

    if not doc:
        return {
            "session_id": str(session.id),
            "language": "javascript",
            "document_content": None,
        }

    return {
        "session_id": str(session.id),
        "language": doc.language,
        "document_content": doc.document_content,
        "updated_at": doc.updated_at,
    }


@router.post("/{session_id}/status")
def update_session_status_endpoint(
    session_id: str,
    status_data: dict,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update session status (session participants only)."""
    try:
        session_uuid = uuid.UUID(session_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid session ID format",
        )

    new_status = status_data.get("status")
    if new_status not in ["pending", "accepted", "rejected", "completed", "cancelled"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid status",
        )

    user = get_current_user_from_db(db, current_user)

    session = get_session_by_id(db, session_uuid)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    # Enforce role-specific, valid state transitions.
    if new_status in {"accepted", "rejected"}:
        if user.id != session.mentor_id or user.role != "mentor":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the assigned mentor can accept or reject this session")
        if session.status != "pending":
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=f"Only pending sessions can be accepted or rejected (current: {session.status})")
    elif new_status == "cancelled":
        if user.id != session.student_id or user.role != "student":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the requesting student can cancel this session")
        if session.status not in {"pending", "accepted"}:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=f"Session cannot be cancelled from status {session.status}")
    elif new_status == "completed":
        if user.id != session.mentor_id or user.role != "mentor":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the assigned mentor can complete this session")
        if session.status != "accepted":
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Only accepted sessions can be completed")
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="The requested status transition is not allowed")

    return update_session_status(db, session_uuid, new_status)


@router.post("/{session_id}/document")
def update_session_document_endpoint(
    session_id: str,
    document_data: SessionDocumentUpdate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update session document content and language (session participants only)."""
    try:
        session_uuid = uuid.UUID(session_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid session ID format",
        )

    user = get_current_user_from_db(db, current_user)

    session = get_session_by_id(db, session_uuid)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    # Verify the user is a participant
    if session.mentor_id != user.id and session.student_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this session's document",
        )

    doc = update_session_document(
        db,
        session_id=session_uuid,
        language=document_data.language,
        document_content=document_data.document_content,
    )

    return {
        "session_id": str(session.id),
        "language": doc.language,
        "document_content": doc.document_content,
        "updated_at": doc.updated_at,
    }


# Store active WebSocket connections per session_id for signaling relay.
_signaling_connections: dict[str, dict[str, WebSocket]] = {}
_signaling_pending: dict[str, list[dict]] = {}


@router.websocket("/ws/signaling")
async def signaling(websocket: WebSocket):
    """Authenticated WebRTC signaling relay for the two session participants."""
    token = websocket.query_params.get("token")
    if not token:
        await websocket.close(code=1008, reason="Authentication required")
        return

    try:
        claims = verify_supabase_token(token)
        supabase_user_id = uuid.UUID(claims.get("sub", ""))
    except Exception:
        await websocket.close(code=1008, reason="Invalid authentication token")
        return

    await websocket.accept()
    session_id = None
    user_id = None

    try:
        while True:
            raw_message = await websocket.receive_text()
            try:
                message = json.loads(raw_message)
            except (json.JSONDecodeError, TypeError):
                await websocket.send_text(json.dumps({"type": "error", "message": "Invalid JSON format"}))
                continue

            if session_id is None:
                room_id = message.get("roomId")
                sender_id = message.get("senderId")
                if not room_id or not sender_id:
                    await websocket.send_text(json.dumps({"type": "error", "message": "Missing roomId or senderId"}))
                    continue

                try:
                    claimed_user_id = uuid.UUID(str(sender_id))
                except (ValueError, TypeError):
                    await websocket.send_text(json.dumps({"type": "error", "message": "Invalid senderId"}))
                    continue

                db = SessionLocal()
                try:
                    user = db.query(User).filter(User.supabase_user_id == supabase_user_id).first()
                    session = get_session_by_room_id(db, str(room_id))
                    if not user or user.id != claimed_user_id:
                        await websocket.send_text(json.dumps({"type": "error", "message": "Authenticated user mismatch"}))
                        continue
                    if not session or user.id not in (session.mentor_id, session.student_id):
                        await websocket.send_text(json.dumps({"type": "error", "message": "Not authorized for this session"}))
                        continue
                    if session.status not in {"accepted", "completed"}:
                        await websocket.send_text(json.dumps({"type": "error", "message": "This session is not available for joining"}))
                        continue
                    session_id = str(session.id)
                    user_id = str(user.id)
                finally:
                    db.close()

                room = _signaling_connections.setdefault(session_id, {})
                previous = room.get(user_id)
                if previous and previous is not websocket:
                    try:
                        await previous.close(code=1000, reason="Connection replaced")
                    except Exception:
                        pass
                room[user_id] = websocket
                await websocket.send_text(json.dumps({"type": "ready", "sessionId": session_id, "userId": user_id}))
                # Deliver offers/candidates sent before this participant connected.
                pending = _signaling_pending.pop(session_id, [])
                for queued_message in pending:
                    if queued_message.get("senderId") != user_id:
                        await websocket.send_text(json.dumps(queued_message))
                continue

            if message.get("type") not in {"offer", "answer", "ice-candidate"}:
                await websocket.send_text(json.dumps({"type": "error", "message": "Unsupported signaling message"}))
                continue

            room = _signaling_connections.get(session_id, {})
            relayed = False
            for participant_id, client_ws in list(room.items()):
                if participant_id == user_id:
                    continue
                try:
                    await client_ws.send_text(json.dumps({**message, "senderId": user_id}))
                    relayed = True
                except Exception:
                    room.pop(participant_id, None)

            if not relayed:
                _signaling_pending.setdefault(session_id, []).append({**message, "senderId": user_id})
                # Keep only the most recent 100 signaling messages per room.
                _signaling_pending[session_id] = _signaling_pending[session_id][-100:]

            await websocket.send_text(json.dumps({"type": "ack", "messageType": message.get("type")}))

    except WebSocketDisconnect:
        pass
    finally:
        if session_id and user_id:
            room = _signaling_connections.get(session_id, {})
            if room.get(user_id) is websocket:
                room.pop(user_id, None)
            if not room:
                _signaling_connections.pop(session_id, None)
                _signaling_pending.pop(session_id, None)
