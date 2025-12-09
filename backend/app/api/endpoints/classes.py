from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select, SQLModel
from typing import List, Optional

from app.db.database import get_session
from app.db.models import ClassGrade, User
from app.api.deps import get_current_admin_user

router = APIRouter()

# --- Schemas for Class data ---

class ClassGradeCreate(SQLModel):
    name: str
    description: Optional[str] = None

class ClassGradeOut(ClassGradeCreate):
    id: int
    owner_id: int

class ClassGradeUpdate(SQLModel):
    name: Optional[str] = None
    description: Optional[str] = None

# --- API Endpoints ---

@router.post("/", response_model=ClassGradeOut, status_code=status.HTTP_201_CREATED)
def create_class(
    *,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user),
    class_in: ClassGradeCreate
):
    """
    Create a new Class/Grade. (Admin only)
    """
    db_class = ClassGrade.model_validate(class_in, update={"owner_id": current_user.id})
    session.add(db_class)
    session.commit()
    session.refresh(db_class)
    return db_class

@router.get("/", response_model=List[ClassGradeOut])
def read_classes(
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user)
):
    """
    Retrieve all Classes/Grades. (Admin only)
    """
    classes = session.exec(select(ClassGrade)).all()
    return classes

@router.patch("/{class_id}", response_model=ClassGradeOut)
def update_class(
    *,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user),
    class_id: int,
    class_in: ClassGradeUpdate
):
    """
    Update a Class/Grade. (Admin only)
    """
    db_class = session.get(ClassGrade, class_id)
    if not db_class:
        raise HTTPException(status_code=404, detail="Class not found")
    
    class_data = class_in.model_dump(exclude_unset=True)
    for key, value in class_data.items():
        setattr(db_class, key, value)
        
    session.add(db_class)
    session.commit()
    session.refresh(db_class)
    return db_class

@router.delete("/{class_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_class(
    *,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user),
    class_id: int
):
    """
    Delete a Class/Grade. (Admin only)
    (Fails if Subjects are attached)
    """
    db_class = session.get(ClassGrade, class_id)
    if not db_class:
        raise HTTPException(status_code=404, detail="Class not found")
    
    try:
        session.delete(db_class)
        session.commit()
    except Exception as e:
        session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot delete class: It may have subjects attached. ({e})",
        )
    
    return