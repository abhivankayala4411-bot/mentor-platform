from fastapi import APIRouter, Depends, HTTPException, status
from app.core.security import get_current_user
from app.database.base import get_db
from sqlalchemy.orm import Session
from app.models.user import User
from app.models.session import Session as SessionModel
import uuid

router = APIRouter()


def get_admin_user(current_user: dict, db: Session) -> User:
    """Resolve the authenticated local user and require the admin role."""
    supabase_user_id = current_user.get("sub")
    if not supabase_user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token: missing user ID",
        )

    try:
        supabase_user_id_uuid = uuid.UUID(str(supabase_user_id))
    except (ValueError, TypeError, AttributeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token: malformed user ID",
        )

    user = db.query(User).filter(User.supabase_user_id == supabase_user_id_uuid).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access required",
        )

    return user


@router.get("/admin/stats")
def get_admin_stats(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get platform statistics for administrators."""
    get_admin_user(current_user, db)

    total_users = db.query(User).count()
    total_mentors = db.query(User).filter(User.role == "mentor").count()
    total_students = db.query(User).filter(User.role == "student").count()
    total_sessions = db.query(SessionModel).count()
    active_sessions = db.query(SessionModel).filter(SessionModel.status == "accepted").count()
    completed_sessions = db.query(SessionModel).filter(SessionModel.status == "completed").count()

    return {
        "totalUsers": total_users,
        "totalMentors": total_mentors,
        "totalStudents": total_students,
        "totalSessions": total_sessions,
        "activeSessions": active_sessions,
        "completedSessions": completed_sessions,
    }


@router.get("/admin/users")
def get_admin_users(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get all users for administrators."""
    get_admin_user(current_user, db)

    users = db.query(User).all()
    return [
        {
            "id": str(u.id),
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
        for u in users
    ]


@router.get("/admin/sessions")
def get_admin_sessions(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get all sessions for administrators."""
    get_admin_user(current_user, db)

    sessions = db.query(SessionModel).all()
    return [
        {
            "id": str(s.id),
            "room_id": s.room_id,
            "topic": None,
            "status": s.status,
            "scheduled_at": s.scheduled_at.isoformat() if s.scheduled_at else None,
        }
        for s in sessions
    ]
