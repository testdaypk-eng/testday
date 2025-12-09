from pydantic import BaseModel, Field, model_validator
from typing import List, Optional, Literal, Any
import json
from sqlmodel import SQLModel, Field as SQLField, Column, JSON

# --- QuestionOption Schemas ---

class QuestionOptionBase(BaseModel):
    text: str
    is_correct: bool = False

class QuestionOptionCreate(QuestionOptionBase):
    pass

class QuestionOptionOut(QuestionOptionBase):
    id: int

# --- Chapter Schema (Needed for nested display) ---
class ChapterOut(BaseModel):
    id: int
    name: str
    chapter_number: int
    subject_id: int

# --- Question Base ---
class QuestionBase(SQLModel):
    text: Any 
    question_type: str = SQLField(index=True)
    difficulty: str = SQLField(index=True)
    marks: int
    tags: Optional[List[str]] = SQLField(default=None, sa_column=Column(JSON))
    explanation: Optional[str] = None

# --- Question Create Schema (This was causing the error) ---
class QuestionCreate(QuestionBase):
    chapter_id: int
    options: Optional[List[QuestionOptionCreate]] = None
    model_answer: Optional[str] = None
    
    @model_validator(mode='after')
    def check_question_type(self) -> 'QuestionCreate':
        if self.question_type == 'mcq' and (not self.options or len(self.options) == 0):
            raise ValueError("MCQs must have at least one option")
        if self.question_type == 'mcq' and not any(opt.is_correct for opt in self.options):
            raise ValueError("MCQs must have at least one correct answer")
        if self.question_type != 'mcq' and self.options:
            raise ValueError("Options should only be provided for MCQs")
        if self.question_type == 'mcq' and self.model_answer:
            raise ValueError("Model answer should not be provided for MCQs")
        
        # Convert plain text to JSON format if needed
        if isinstance(self.text, str) and not self.text.strip().startswith('{'):
            self.text = json.dumps({"ops":[{"insert": self.text + "\n"}]})
            
        return self

# --- Question Out Schema ---
class QuestionOut(QuestionBase):
    id: int
    question_number: int
    chapter_id: int
    chapter: ChapterOut
    options: List[QuestionOptionOut] = []
    model_answer: Optional[str] = None

# --- Question Update Schema ---
class QuestionUpdate(SQLModel):
    text: Optional[Any] = None 
    question_type: Optional[Literal['mcq', 'short', 'long']] = None
    difficulty: Optional[Literal['easy', 'medium', 'hard']] = None
    marks: Optional[int] = None
    tags: Optional[List[str]] = None
    explanation: Optional[str] = None
    chapter_id: Optional[int] = None
    model_answer: Optional[str] = None
    options: Optional[List[QuestionOptionCreate]] = None