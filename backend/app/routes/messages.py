from fastapi import APIRouter, Depends, HTTPException, status, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session, joinedload
from app.core.security import get_current_user
from app.database.base import get_db
from app.services.message_service import (
    create_message,
    get_messages_for_session,
    verify_session_access,
)
from app.models.message import Message
from app.models.user import User
from app.schemas.message import MessageOut, MessageBase
import uuid
import json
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


@router.get("/{session_id}", response_model=List[MessageOut])
def get_chat_history(
    session_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get chat history for a session."""
    try:
        session_uuid = uuid.UUID(session_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid session ID format",
        )

    user = get_current_user_from_db(db, current_user)

    # Verify the user has access to this session
    if not verify_session_access(db, session_uuid, user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this session's chat",
        )

    messages = get_messages_for_session(db, session_uuid)
    return messages


@router.post("", response_model=MessageOut)
def send_message(
    message_data: MessageBase,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Send a message to a session chat."""
    try:
        session_uuid = uuid.UUID(message_data.session_id)
        sender_uuid = uuid.UUID(message_data.sender_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid ID format",
        )

    user = get_current_user_from_db(db, current_user)

    # Verify the sender is the authenticated user
    if sender_uuid != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot send messages as another user",
        )

    # Verify the user has access to this session
    if not verify_session_access(db, session_uuid, user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to send messages to this session",
        )

    message = create_message(
        db,
        session_id=session_uuid,
        sender_id=sender_uuid,
        message=message_data.message,
        message_type=message_data.message_type,
    )

    return message


@router.websocket("/ws/chat/{session_id}")
async def chat_ws(websocket: WebSocket, session_id: str):
    """WebSocket endpoint for real-time chat in a session."""
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_text()
            try:
                message_data = json.loads(data)
                response = {
                    **message_data,
                    "timestamp": datetime.utcnow().isoformat(),
                    "type": "chat_message",
                }
                await websocket.send_text(json.dumps(response))
            except json.JSONDecodeError:
                await websocket.send_text(json.dumps({
                    "type": "error",
                    "message": "Invalid JSON format",
                }))
    except WebSocketDisconnect:
        pass
