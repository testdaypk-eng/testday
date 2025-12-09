from fastapi import APIRouter, Depends, HTTPException, status
# --- UPDATED IMPORTS ---
from sqlmodel import Session, select, SQLModel, func
from typing import List, Optional

from app.db.database import get_session
# --- UPDATED IMPORTS ---
from app.db.models import Chapter, Subject, User, ClassGrade
from app.api.deps import get_current_admin_user

router = APIRouter()

# --- Schemas for Chapter data ---

class ChapterCreate(SQLModel):
    name: str
    description: Optional[str] = None
    subject_id: int

class ChapterOut(SQLModel): # --- UPDATED ---
    id: int
    name: str
    description: Optional[str]
    subject_id: int
    chapter_number: int # --- ADDED ---

class ChapterUpdate(SQLModel):
    name: Optional[str] = None
    description: Optional[str] = None
    # We will handle re-ordering separately if needed

# --- API Endpoints ---

@router.post("/", response_model=ChapterOut, status_code=status.HTTP_201_CREATED)
def create_chapter(
    *,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user),
    chapter_in: ChapterCreate
):
    """
    Create a new chapter linked to a subject. (Admin only)
    This will automatically assign the next chapter number.
    """
    subject = session.get(Subject, chapter_in.subject_id)
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found",
        )
    
    # --- AUTO-NUMBERING LOGIC ---
    max_num = session.exec(
        select(func.max(Chapter.chapter_number))
        .where(Chapter.subject_id == chapter_in.subject_id)
    ).one_or_none()
    
    new_chapter_number = (max_num or 0) + 1
    # --- END LOGIC ---
    
    db_chapter = Chapter.model_validate(chapter_in, update={"chapter_number": new_chapter_number})
    session.add(db_chapter)
    session.commit()
    session.refresh(db_chapter)
    return db_chapter

@router.get("/by_subject/{subject_id}", response_model=List[ChapterOut])
def read_chapters_by_subject(
    *,
    subject_id: int,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user)
):
    """
    Get all chapters for a specific subject, ordered by chapter_number.
    """
    # --- UPDATED: Order by chapter_number ---
    chapters = session.exec(
        select(Chapter)
        .where(Chapter.subject_id == subject_id)
        .order_by(Chapter.chapter_number)
    ).all()
    return chapters

@router.patch("/{chapter_id}", response_model=ChapterOut)
def update_chapter(
    *,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user),
    chapter_id: int,
    chapter_in: ChapterUpdate
):
    """
    Update a chapter's details (name, description).
    """
    db_chapter = session.get(Chapter, chapter_id)
    if not db_chapter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chapter not found",
        )
    
    chapter_data = chapter_in.model_dump(exclude_unset=True)
    for key, value in chapter_data.items():
        setattr(db_chapter, key, value)
    
    session.add(db_chapter)
    session.commit()
    session.refresh(db_chapter)
    return db_chapter

@router.delete("/{chapter_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_chapter(
    *,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user),
    chapter_id: int
):
    """
    Delete a chapter. (Admin only)
    """
    db_chapter = session.get(Chapter, chapter_id)
    if not db_chapter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chapter not found",
        )
    
    try:
        session.delete(db_chapter)
        session.commit()
    except Exception as e:
        session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot delete chapter: It may have questions attached. ({e})",
        )
    
    return