from fastapi import APIRouter, HTTPException, Depends, status
from sqlalchemy.orm import Session
from app.core.security import get_current_user
from app.database.base import get_db
from app.services.auth_service import get_or_create_user, get_user_by_id
from app.schemas.user import UserCreate, UserOut
from app.models.user import User
import uuid

router = APIRouter()


@router.post("/register", response_model=UserOut)
def register(user_data: UserCreate, current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Register a new user by syncing from Supabase Auth."""
    try:
        # Never trust identity fields supplied by the browser; bind registration to the verified JWT.
        try:
            token_user_id = uuid.UUID(str(current_user.get("sub", "")))
        except (ValueError, TypeError):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token subject")
        token_email = (current_user.get("email") or "").strip().lower()
        if not token_email or token_user_id != user_data.supabase_user_id or token_email != str(user_data.email).strip().lower():
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Registration identity does not match the authenticated account")
        metadata = current_user.get("user_metadata") or {}
        token_name = str(metadata.get("name") or user_data.name).strip()
        token_role = str(metadata.get("role") or user_data.role).strip().lower()
        if token_role not in {"student", "mentor"}:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid account role")
        user = get_or_create_user(
            db,
            supabase_user_id=token_user_id,
            email=token_email,
            name=token_name,
            role=token_role,
        )
        return user
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Registration failed: {str(e)}",
        )


@router.post("/login")
def login():
    """Login is handled by Supabase Auth on the frontend."""
    return {"message": "Login handled by Supabase Auth on frontend. Use /auth/me to verify token."}


@router.get("/me", response_model=UserOut)
def get_me(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Get the current authenticated user's profile from the local database."""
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
