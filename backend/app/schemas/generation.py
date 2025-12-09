from pydantic import BaseModel, Field, field_validator
from typing import List, Optional, Literal

class QuestionRequest(BaseModel):
    """Specifies the count and marks for a type of question."""
    count: int = Field(..., gt=0)
    marks_per_question: int = Field(..., gt=0)

class GenerationRequest(BaseModel):
    """This is the main JSON body for the /api/generate endpoint."""
    title: str = Field(default="Mid-Term Examination")
    
    # --- YEH MISSING THA, ISAY ZAROOR ADD KAREIN ---
    institute_name: Optional[str] = None 
    # -----------------------------------------------
    
    subject_id: int
    chapter_ids: List[int] = Field(..., min_length=1)
    
    mcq_request: Optional[QuestionRequest] = None
    short_request: Optional[QuestionRequest] = None
    long_request: Optional[QuestionRequest] = None
    
    time_allowed_minutes: int = Field(default=90, gt=0)
    shuffle: bool = Field(default=False)

class GeneratedPaperMeta(BaseModel):
    """The response metadata sent back to the client."""
    paper_id: int
    title: str
    subject_name: str
    total_marks: int
    time_allowed_minutes: int
    student_pdf_url: str
    teacher_pdf_url: str


# --- RENAMED: 'LLMPaperMeta' is now 'PdfPaperMeta' ---
class PdfPaperMeta(BaseModel):
    """Data structure for the PDF template header."""
    institute_name: str 
    title: str
    subject: str
    scope: str
    requested_by: str
    total_marks: int
    time_allowed_minutes: int

# --- RENAMED: 'LLMQuestion' is now 'PdfQuestion' ---
class PdfQuestion(BaseModel):
    """Data structure for a single question in the PDF template."""
    id: str
    type: Literal["mcq", "short", "long"]
    chapter_id: str
    difficulty: Literal["easy", "medium", "hard"]
    marks: int
    text: str
    options: Optional[List[str]] = None
    answer: str
    explanation: Optional[str] = None

    @field_validator('options')
    def check_options_for_mcq(cls, v, info):
        field_values = info.data
        if field_values.get('type') == 'mcq' and (v is None or len(v) != 4):
            # Allow for 0 options if it's not an mcq
            if field_values.get('type') != 'mcq' and v is None:
                return v
            # But if it IS an mcq, it must have 4 options
            if field_values.get('type') == 'mcq':
                 raise ValueError("MCQs must have exactly 4 options")
        if field_values.get('type') != 'mcq' and v is not None:
            raise ValueError("Options should only be provided for MCQs")
        return v