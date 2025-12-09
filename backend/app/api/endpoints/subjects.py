
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select, SQLModel
from typing import List, Optional

from app.db.database import get_session
# --- UPDATED IMPORTS ---
from app.db.models import Subject, User, ClassGrade
from app.api.deps import get_current_admin_user

router = APIRouter()

# --- UPDATED SCHEMAS ---
class SubjectCreate(SQLModel):
    name: str
    class_id: int # Must provide the class it belongs to

class SubjectOut(SQLModel):
    id: int
    name: str
    class_id: int
# --- END UPDATES ---

@router.post("/", response_model=SubjectOut)
def create_subject(
    *,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user),
    subject_in: SubjectCreate
):
    """
    Create a new subject linked to a class. (Admin only)
    """
    # Check if the class exists
    class_grade = session.get(ClassGrade, subject_in.class_id)
    if not class_grade:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Class/Grade not found",
        )
    
    db_subject = Subject.model_validate(subject_in)
    session.add(db_subject)
    session.commit()
    session.refresh(db_subject)
    return db_subject


@router.get("/by_class/{class_id}", response_model=List[SubjectOut])
def read_subjects_by_class(
    *,
    class_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user)
):
    """
    Retrieve all subjects for a specific class. (Admin only)
    """
    subjects = session.exec(
        select(Subject).where(Subject.class_id == class_id)
    ).all()
    return subjects