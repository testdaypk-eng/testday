### File: backend/app/schemas/exam.py (Updated)
from pydantic import BaseModel
from typing import List, Optional, Any
from datetime import datetime
from app.db.models import UserOut # Import UserOut from models

# --- Student-Facing Schemas ---

class StudentQuestionOptionOut(BaseModel):
    id: int
    text: str

class StudentQuestionOut(BaseModel):
    id: int
    text: Any
    question_type: str
    marks: int
    options: List[StudentQuestionOptionOut] = []

class ExamTakeSessionOut(BaseModel):
    session_uuid: str
    title: str
    time_allowed_minutes: int
    status: str
    questions: List[StudentQuestionOut]

class StudentAnswerIn(BaseModel):
    question_id: int
    mcq_answer_id: Optional[int] = None
    short_long_answer_text: Optional[str] = None

class ExamSubmissionIn(BaseModel):
    answers: List[StudentAnswerIn]

# --- Admin/Grading Schemas ---

class GradedAnswerOut(BaseModel):
    id: int
    question_id: int
    question_text: Any
    mcq_answer_id: Optional[int] = None
    short_long_answer_text: Optional[str] = None
    model_answer: Optional[str] = None
    model_options: List[StudentQuestionOptionOut] = []
    correct_option_id: Optional[int] = None
    is_correct: Optional[bool] = None
    awarded_marks: Optional[float] = None
    max_marks: int

class GradingDetailOut(BaseModel):
    id: int
    session_uuid: str
    title: str
    status: str
    submitted_at: Optional[datetime]
    student: UserOut
    total_marks: int
    score: Optional[float]
    # --- FIX: Corrected typo 'GradadedAnswerOut' ---
    answers: List[GradedAnswerOut]

class GradeAnswerIn(BaseModel):
    awarded_marks: float

GradingDetailOut.model_rebuild()