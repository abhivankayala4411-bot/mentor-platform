from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from app.core.security import get_current_user
from app.database.base import get_db
from app.services.session_service import get_mentors, get_mentor_profile
from app.models.user import User
from app.models.mentor_profile import MentorProfile
import uuid
from typing import List, Optional

router = APIRouter()


@router.get("")
def list_mentors(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """List all available mentors with their profiles."""
    mentors = (
        db.query(User)
        .options(joinedload(User.mentor_profile))
        .filter(User.role == "mentor")
        .all()
    )

    result = []
    for mentor in mentors:
        profile = mentor.mentor_profile
        result.append({
            "id": str(mentor.id),
            "name": mentor.name,
            "email": mentor.email,
            "role": mentor.role,
            "profile_image": mentor.profile_image,
            "expertise": profile.expertise if profile else [],
            "experience": profile.experience if profile else 0,
            "description": profile.description if profile else "",
            "availability": profile.availability if profile else None,
            "created_at": mentor.created_at,
        })

    return {"mentors": result}


@router.get("/{mentor_id}")
def get_mentor(mentor_id: str, current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Get a specific mentor's profile by ID."""
    try:
        mentor_uuid = uuid.UUID(mentor_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid mentor ID format",
        )

    mentor = (
        db.query(User)
        .options(joinedload(User.mentor_profile))
        .filter(User.id == mentor_uuid, User.role == "mentor")
        .first()
    )

    if not mentor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mentor not found",
        )

    profile = mentor.mentor_profile
    return {
        "id": str(mentor.id),
        "name": mentor.name,
        "email": mentor.email,
        "role": mentor.role,
        "profile_image": mentor.profile_image,
        "expertise": profile.expertise if profile else [],
        "experience": profile.experience if profile else 0,
        "description": profile.description if profile else "",
        "availability": profile.availability if profile else None,
        "created_at": mentor.created_at,
    }


@router.put("/{mentor_id}")
def update_mentor_profile(
    mentor_id: str,
    expertise: Optional[List[str]] = None,
    experience: Optional[int] = None,
    description: Optional[str] = None,
    availability: Optional[dict] = None,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update a mentor's profile (mentor only)."""
    try:
        mentor_uuid = uuid.UUID(mentor_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid mentor ID format",
        )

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
            detail="User not found",
        )

    # Only the mentor themselves can update their profile
    if user.id != mentor_uuid or user.role != "mentor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to update this mentor profile",
        )

    profile = db.query(MentorProfile).filter(MentorProfile.user_id == mentor_uuid).first()
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mentor profile not found",
        )

    if expertise is not None:
        profile.expertise = expertise
    if experience is not None:
        profile.experience = experience
    if description is not None:
        profile.description = description
    if availability is not None:
        profile.availability = availability

    db.commit()
    db.refresh(profile)

    return {
        "id": str(mentor.id),
        "name": mentor.name,
        "email": mentor.email,
        "role": mentor.role,
        "profile_image": mentor.profile_image,
        "expertise": profile.expertise,
        "experience": profile.experience,
        "description": profile.description,
        "availability": profile.availability,
        "created_at": mentor.created_at,
    }
