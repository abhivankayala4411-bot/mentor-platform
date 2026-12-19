from fastapi import APIRouter, Depends, HTTPException, status, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session
from app.core.security import get_current_user, verify_supabase_token
from app.database.base import get_db, SessionLocal
from app.services.message_service import create_message, get_messages_for_session, verify_session_access
from app.models.user import User
from app.models.session import Session as SessionModel
from app.schemas.message import MessageOut, MessageBase
import uuid
import json
from datetime import datetime, timezone
from typing import List

router = APIRouter()
_chat_connections: dict[str, dict[str, WebSocket]] = {}


def get_current_user_from_db(db: Session, current_user: dict) -> User:
    supabase_user_id = current_user.get("sub")
    try:
        supabase_user_id_uuid = uuid.UUID(str(supabase_user_id))
    except (ValueError, TypeError, AttributeError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token user ID")
    user = db.query(User).filter(User.supabase_user_id == supabase_user_id_uuid).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found. Please register first.")
    return user


@router.get("/{session_id}", response_model=List[MessageOut])
def get_chat_history(session_id: str, current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        session_uuid = uuid.UUID(session_id)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid session ID format")
    user = get_current_user_from_db(db, current_user)
    if not verify_session_access(db, session_uuid, user.id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to access this session's chat")
    return get_messages_for_session(db, session_uuid)


@router.post("", response_model=MessageOut)
def send_message(message_data: MessageBase, current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    user = get_current_user_from_db(db, current_user)
    if message_data.sender_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot send messages as another user")
    if not verify_session_access(db, message_data.session_id, user.id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to send messages to this session")
    return create_message(db, session_id=message_data.session_id, sender_id=user.id, message=message_data.message, message_type=message_data.message_type)


@router.websocket("/ws/chat/{session_id}")
async def chat_ws(websocket: WebSocket, session_id: str):
    token = websocket.query_params.get("token")
    try:
        session_uuid = uuid.UUID(session_id)
        if not token:
            raise ValueError("missing token")
        claims = verify_supabase_token(token)
        supabase_user_id = uuid.UUID(str(claims.get("sub", "")))
    except Exception:
        await websocket.close(code=1008, reason="Authentication required")
        return

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.supabase_user_id == supabase_user_id).first()
        session = db.query(SessionModel).filter(SessionModel.id == session_uuid).first()
        if not user or not session or user.id not in (session.mentor_id, session.student_id):
            await websocket.close(code=1008, reason="Not authorized for this session")
            return
        user_id = str(user.id)
        sender_name = user.name
        sender_role = user.role
    finally:
        db.close()

    await websocket.accept()
    room = _chat_connections.setdefault(str(session_uuid), {})
    room[user_id] = websocket
    try:
        while True:
            raw = await websocket.receive_text()
            try:
                payload = json.loads(raw)
                message_text = str(payload.get("message", "")).strip()
                message_type = payload.get("message_type", "text")
                if not message_text or len(message_text) > 10000 or message_type not in {"text", "code"}:
                    await websocket.send_text(json.dumps({"type": "error", "message": "Invalid message"}))
                    continue
            except (json.JSONDecodeError, AttributeError, TypeError):
                await websocket.send_text(json.dumps({"type": "error", "message": "Invalid JSON format"}))
                continue

            db = SessionLocal()
            try:
                saved = create_message(db, session_id=session_uuid, sender_id=uuid.UUID(user_id), message=message_text, message_type=message_type)
                response = {
                    "id": str(saved.id),
                    "session_id": str(session_uuid),
                    "sender_id": user_id,
                    "sender_name": sender_name,
                    "sender_role": sender_role,
                    "message": saved.message,
                    "message_type": saved.message_type,
                    "timestamp": saved.created_at.isoformat() if saved.created_at else datetime.now(timezone.utc).isoformat(),
                }
            finally:
                db.close()

            for participant_id, client in list(room.items()):
                try:
                    await client.send_text(json.dumps(response))
                except Exception:
                    room.pop(participant_id, None)
    except WebSocketDisconnect:
        pass
    finally:
        if room.get(user_id) is websocket:
            room.pop(user_id, None)
        if not room:
            _chat_connections.pop(str(session_uuid), None)
