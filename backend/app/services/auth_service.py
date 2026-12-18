from sqlalchemy.orm import Session
from app.models.user import User
from app.models.mentor_profile import MentorProfile
from app.models.student_profile import StudentProfile
from app.schemas.user import UserCreate
import uuid


def get_or_create_user(db: Session, supabase_user_id: uuid.UUID, email: str, name: str, role: str) -> User:
    """Get an existing user by Supabase ID or create a new one."""
    user = db.query(User).filter(User.supabase_user_id == supabase_user_id).first()
    if user:
        return user

    user = db.query(User).filter(User.email == email).first()
    if user:
        user.supabase_user_id = supabase_user_id
        db.commit()
        db.refresh(user)
        return user

    user = User(
        supabase_user_id=supabase_user_id,
        email=email,
        name=name,
        role=role,
    )
    db.add(user)
    db.flush()

    if role == "mentor":
        mentor_profile = MentorProfile(user_id=user.id)
        db.add(mentor_profile)
    elif role == "student":
        student_profile = StudentProfile(user_id=user.id)
        db.add(student_profile)

    db.commit()
    db.refresh(user)
    return user


def update_user_profile(db: Session, user_id: uuid.UUID, name: str = None, profile_image: str = None) -> User:
    """Update user profile fields."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return None

    if name is not None:
        user.name = name
    if profile_image is not None:
        user.profile_image = profile_image

    db.commit()
    db.refresh(user)
    return user


def get_user_by_id(db: Session, user_id: uuid.UUID) -> User:
    """Get user by ID."""
    return db.query(User).filter(User.id == user_id).first()


def get_user_by_email(db: Session, email: str) -> User:
    """Get user by email."""
    return db.query(User).filter(User.email == email).first()
