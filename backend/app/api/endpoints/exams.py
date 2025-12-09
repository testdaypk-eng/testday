from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import FileResponse
from sqlmodel import Session, select
from sqlalchemy.orm import selectinload
from typing import List, Optional, Any, Dict
from datetime import datetime
import uuid
import random
import os
import json 
import copy
import math

# NOTE: No arabic_reshaper needed. Playwright + Embedded Font handles it.

from app.db.database import get_session
from app.db.models import ExamSession, ExamAnswer, Question, Subject, User, Chapter, QuestionOption
from app.schemas.exam import ExamTakeSessionOut, StudentQuestionOut, StudentQuestionOptionOut, ExamSubmissionIn
from app.services.auto_grader import auto_grade_mcq
from app.services import pdf_renderer 

router = APIRouter()

def clean_text(data: Any) -> str:
    """Helper to clean Quill JSON."""
    if data is None: return ""
    text = str(data).strip()
    
    if text.startswith('{') or text.startswith('"'):
        try:
            if text.startswith('"') and text.endswith('"'):
                 text = json.loads(text)
            if isinstance(text, str):
                parsed = json.loads(text)
            else:
                parsed = text
            if isinstance(parsed, dict) and 'ops' in parsed:
                return "".join(op.get('insert', '') for op in parsed['ops']).strip()
        except:
            pass
    return text.strip()

def _get_full_report_data(session: Session, db_session: ExamSession) -> Dict[str, Any]:
    db_session = session.exec(
        select(ExamSession).options(selectinload(ExamSession.answers))
        .where(ExamSession.id == db_session.id)
    ).first()
    
    if not db_session:
        raise HTTPException(status_code=404, detail="Exam session not found")

    # RTL Detection
    title_lower = db_session.title.lower()
    is_rtl = "urdu" in title_lower or "islam" in title_lower or "arabic" in title_lower

    report_questions = []
    
    for db_answer in db_session.answers:
        question = session.exec(
            select(Question).options(selectinload(Question.question_options))
            .where(Question.id == db_answer.question_id)
        ).first()
        
        if not question:
            continue
            
        correct_option_id = next((opt.id for opt in question.question_options if opt.is_correct), None)
        
        # Just pass clean text. No reshaping.
        report_questions.append({
            "question_id": question.id,
            "text": clean_text(question.text),
            "type": question.question_type,
            "marks": question.marks,
            "options": [{"id": opt.id, "text": clean_text(opt.text)} for opt in question.question_options],
            "correct_option_id": correct_option_id,
            "student_answer_id": db_answer.mcq_answer_id,
            "is_correct": db_answer.is_correct,
            "explanation": clean_text(question.explanation)
        })
        
    return {
        "title": db_session.title,
        "score": db_session.score,
        "total_marks": db_session.total_marks,
        "submitted_at": db_session.submitted_at,
        "questions": report_questions,
        "is_rtl": is_rtl 
    }

# --- Endpoints ---

import math # <--- Make sure to import this at the top

# ... imports same rahengi ...

@router.post("/start-public-test", response_model=ExamTakeSessionOut)
async def start_public_exam(
    *,
    session: Session = Depends(get_session),
    class_id: int = Query(...),
    subject_id: int = Query(...),
    num_questions: int = Query(15, gt=0) # Default 15, but accepts dynamic
):
    db_subject = session.exec(
        select(Subject).where(Subject.id == subject_id).options(selectinload(Subject.class_grade))
    ).first()
    
    if not db_subject or db_subject.class_id != class_id:
        raise HTTPException(status_code=404, detail="Subject not found.")

    # Fetch all valid MCQs
    available_mcqs = session.exec(
        select(Question)
        .options(selectinload(Question.question_options)) 
        .where(
            Question.chapter_id.in_(select(Chapter.id).where(Chapter.subject_id == subject_id)),
            Question.question_type == 'mcq'
        )
    ).all()

    # --- LOGIC: Handle Question Count ---
    # Agar database mein 100 sawal nahi hain, to jitne hain utne hi de do
    total_available = len(available_mcqs)
    
    if total_available == 0:
         raise HTTPException(status_code=422, detail="No MCQs found for this subject.")

    # Agar user ne 100 mange lekin database mein 50 hain, to 50 hi milenge
    final_question_count = min(num_questions, total_available)
    
    selected_questions = random.sample(available_mcqs, final_question_count)

    # --- LOGIC: Dynamic Time Calculation ---
    # Formula: 30 Seconds (0.5 min) per question.
    # Example: 10 Qs = 5 Mins. 20 Qs = 10 Mins.
    # Minimum time: 2 minutes.
    calculated_time = math.ceil(final_question_count * 0.5)
    if calculated_time < 2: calculated_time = 2

    dummy_admin_user = session.get(User, 1)
    student_id = dummy_admin_user.id if dummy_admin_user else 1

    db_session = ExamSession(
        session_uuid=str(uuid.uuid4()),
        title=f"Live Test: {db_subject.name} ({db_subject.class_grade.name})",
        status="in_progress",
        total_marks=len(selected_questions), 
        student_id=student_id,
        time_allowed_minutes=calculated_time, # <--- DYNAMIC TIME HERE
        score=0,
    )
    session.add(db_session)
    session.commit()
    session.refresh(db_session)
    
    student_questions_out = []
    for db_q in selected_questions:
        answer_slot = ExamAnswer(
            session_id=db_session.id,
            question_id=db_q.id,
            awarded_marks=None,
            is_correct=None
        )
        session.add(answer_slot)
        opts = db_q.question_options
        student_questions_out.append(
            StudentQuestionOut(
                id=db_q.id,
                text=clean_text(db_q.text),
                question_type=db_q.question_type,
                marks=db_q.marks,
                options=[StudentQuestionOptionOut(id=opt.id, text=clean_text(opt.text)) for opt in opts]
            )
        )
    session.commit()
    
    return ExamTakeSessionOut(
        session_uuid=db_session.session_uuid,
        title=db_session.title,
        time_allowed_minutes=db_session.time_allowed_minutes,
        status="in_progress",
        questions=student_questions_out
    )

@router.post("/{session_uuid}/submit", response_model=Dict[str, Any])
async def submit_exam(
    *,
    session: Session = Depends(get_session),
    session_uuid: str,
    submission: ExamSubmissionIn
):
    db_session = session.exec(select(ExamSession).where(ExamSession.session_uuid == session_uuid)).first()
    if not db_session: raise HTTPException(404, "Not found")
    
    total_score = 0.0
    for student_answer in submission.answers:
        db_answer = session.exec(select(ExamAnswer).where(ExamAnswer.session_id == db_session.id, ExamAnswer.question_id == student_answer.question_id)).first()
        if db_answer:
            db_answer.mcq_answer_id = student_answer.mcq_answer_id
            question = session.get(Question, db_answer.question_id)
            if question:
                auto_grade_mcq(session, db_answer)
                if db_answer.awarded_marks: total_score += db_answer.awarded_marks
            session.add(db_answer)

    db_session.status = "submitted"
    db_session.submitted_at = datetime.utcnow()
    db_session.score = total_score
    session.add(db_session)
    session.commit()
    return _get_full_report_data(session, db_session)

@router.get("/{session_uuid}", response_model=ExamTakeSessionOut)
async def get_exam_session_for_student(
    *,
    session: Session = Depends(get_session),
    session_uuid: str
):
    db_session = session.exec(select(ExamSession).where(ExamSession.session_uuid == session_uuid)).first()
    if not db_session: raise HTTPException(404, "Not found")
    
    if db_session.status == "pending":
         db_session.status = "in_progress"
         db_session.started_at = datetime.utcnow()
         session.add(db_session)
         session.commit()
         session.refresh(db_session)
    
    db_answers = session.exec(select(ExamAnswer).where(ExamAnswer.session_id == db_session.id)).all()
    student_questions_out = []
    for answer_slot in db_answers:
        db_q = session.exec(select(Question).options(selectinload(Question.question_options)).where(Question.id == answer_slot.question_id)).first()
        if db_q:
            student_questions_out.append(
                StudentQuestionOut(
                    id=db_q.id,
                    text=clean_text(db_q.text),
                    question_type=db_q.question_type,
                    marks=db_q.marks,
                    options=[StudentQuestionOptionOut(id=opt.id, text=clean_text(opt.text)) for opt in db_q.question_options]
                )
            )
    return ExamTakeSessionOut(
        session_uuid=db_session.session_uuid,
        title=db_session.title,
        time_allowed_minutes=db_session.time_allowed_minutes,
        status=db_session.status,
        questions=student_questions_out
    )

@router.get("/{session_uuid}/report")
async def get_exam_report(
    *,
    session: Session = Depends(get_session),
    session_uuid: str
):
    db_session = session.exec(select(ExamSession).where(ExamSession.session_uuid == session_uuid)).first()
    if not db_session: raise HTTPException(404, "Not found")
    return _get_full_report_data(session, db_session)

@router.get("/{session_uuid}/download-report")
async def download_exam_report(
    *,
    session: Session = Depends(get_session),
    session_uuid: str
):
    db_session = session.exec(select(ExamSession).where(ExamSession.session_uuid == session_uuid)).first()
    if not db_session: raise HTTPException(404, "Not found")

    report_data = _get_full_report_data(session, db_session)
    
    percentage = 0
    if report_data['total_marks'] > 0:
        percentage = round((report_data['score'] / report_data['total_marks']) * 100, 1)

    title_lower = report_data['title'].lower()
    is_rtl = "urdu" in title_lower or "islam" in title_lower or "arabic" in title_lower

    template_data = {
        "meta": {
            "title": report_data['title'],
            "score": report_data['score'],
            "total_marks": report_data['total_marks'],
            "percentage": percentage,
            "date": db_session.submitted_at.strftime("%Y-%m-%d %H:%M") if db_session.submitted_at else "N/A"
        },
        "questions": report_data['questions'],
        "is_rtl": is_rtl
    }

    filename = f"report_{session_uuid}.pdf"
    file_path = f"data/generated_papers/{filename}"
    
    # Note: We don't pass use_default_css anymore as styles are inline
    await pdf_renderer.render_paper_to_pdf("student_report.html", template_data, file_path)
    
    return FileResponse(file_path, media_type='application/pdf', filename=filename)