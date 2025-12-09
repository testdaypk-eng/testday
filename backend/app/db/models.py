from sqlmodel import Field, SQLModel, Relationship, JSON, Column
from typing import Optional, List, Dict, Any
from datetime import datetime
from sqlalchemy import Text, UnicodeText, String
from sqlalchemy.dialects.postgresql import JSONB

# --- Helper for robustness ---
# We add __table_args__ to models to prevent "Table already defined" errors
# during complex import cycles or reloads.
common_table_args = {"extend_existing": True}

# --- User and Auth Models ---

class UserBase(SQLModel):
    email: str = Field(sa_column=Column(String(255), unique=True, index=True))
    full_name: Optional[str] = None
    is_active: bool = Field(default=True)
    is_admin: bool = Field(default=False)

class User(UserBase, table=True):
    __table_args__ = common_table_args
    id: Optional[int] = Field(default=None, primary_key=True)
    hashed_password: str
    
    classes: List["ClassGrade"] = Relationship(back_populates="owner")
    exam_sessions: List["ExamSession"] = Relationship(back_populates="student")

class UserCreate(UserBase):
    password: str

class UserOut(UserBase):
    id: int

# --- ClassGrade Model ---
class ClassGrade(SQLModel, table=True):
    __table_args__ = common_table_args
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(sa_column=Column(String(255), index=True, unique=True))
    description: Optional[str] = None
    
    owner_id: int = Field(foreign_key="user.id")
    owner: User = Relationship(back_populates="classes")
    
    subjects: List["Subject"] = Relationship(back_populates="class_grade")

# --- Subject Model ---
class Subject(SQLModel, table=True):
    __table_args__ = common_table_args
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(sa_column=Column(String(255), index=True))
    
    class_id: int = Field(foreign_key="classgrade.id")
    class_grade: ClassGrade = Relationship(back_populates="subjects")
    
    chapters: List["Chapter"] = Relationship(back_populates="subject")

# --- Chapter Model ---
class Chapter(SQLModel, table=True):
    __table_args__ = common_table_args
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(sa_column=Column(String(255), index=True))
    description: Optional[str] = None
    chapter_number: int = Field(index=True)
    
    subject_id: int = Field(foreign_key="subject.id")
    subject: Subject = Relationship(back_populates="chapters")
    
    questions: List["Question"] = Relationship(back_populates="chapter")

# --- Question Bank Models ---

class QuestionBase(SQLModel):
    text: str = Field(sa_column=Column(Text)) 
    question_type: str = Field(index=True)
    difficulty: str = Field(index=True)
    marks: int
    tags: Optional[List[str]] = Field(default=None, sa_column=Column(JSONB))
    explanation: Optional[str] = None

class Question(QuestionBase, table=True):
    __table_args__ = common_table_args
    id: Optional[int] = Field(default=None, primary_key=True)
    question_number: int = Field(index=True)
    chapter_id: int = Field(foreign_key="chapter.id")
    chapter: Chapter = Relationship(back_populates="questions")
    
    question_options: List["QuestionOption"] = Relationship(back_populates="question")
    
    model_answer: Optional[str] = Field(sa_column=Column(UnicodeText), default=None)

class QuestionOption(SQLModel, table=True):
    __table_args__ = common_table_args
    id: Optional[int] = Field(default=None, primary_key=True)
    text: str = Field(sa_column=Column(UnicodeText))
    is_correct: bool = Field(default=False)
    
    question_id: int = Field(foreign_key="question.id")
    question: Question = Relationship(back_populates="question_options")

# --- Exam Session (Online Exam) Models ---

class ExamSession(SQLModel, table=True):
    __tablename__ = "exam_session"
    __table_args__ = {"extend_existing": True}
    id: Optional[int] = Field(default=None, primary_key=True)
    session_uuid: str = Field(unique=True, index=True)
    title: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    started_at: Optional[datetime] = None
    submitted_at: Optional[datetime] = None
    status: str = Field(default="pending", index=True)
    total_marks: int
    score: Optional[float] = None
    
    time_allowed_minutes: int = Field(default=30) 

    student_id: int = Field(foreign_key="user.id")
    student: User = Relationship(back_populates="exam_sessions")
    answers: List["ExamAnswer"] = Relationship(back_populates="session")

class ExamAnswer(SQLModel, table=True):
    __tablename__ = "exam_answer"
    __table_args__ = {"extend_existing": True}
    id: Optional[int] = Field(default=None, primary_key=True)
    
    session_id: int = Field(foreign_key="exam_session.id")
    session: ExamSession = Relationship(
        back_populates="answers",
        sa_relationship_kwargs={"lazy": "joined"}
    )
    
    question_id: int = Field(foreign_key="question.id")
    
    mcq_answer_id: Optional[int] = Field(default=None, foreign_key="questionoption.id")
    short_long_answer_text: Optional[str] = None
    
    is_correct: Optional[bool] = None
    awarded_marks: Optional[float] = None