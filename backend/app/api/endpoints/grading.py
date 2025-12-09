from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select, func, SQLModel
from sqlalchemy.orm import selectinload
from typing import List

from app.db.database import get_session
from app.db.models import User, ExamSession, ExamAnswer, Question, QuestionOption, UserOut
from app.api.deps import get_current_admin_user
from app.schemas.exam import GradingDetailOut, GradedAnswerOut, GradeAnswerIn, StudentQuestionOptionOut

router = APIRouter()

@router.get("/", response_model=List[GradingDetailOut])
def get_submitted_exams(
    *,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user)
):
    query = select(ExamSession).options(selectinload(ExamSession.student)).where(
        (ExamSession.status == "submitted") | (ExamSession.status == "graded")
    ).order_by(ExamSession.submitted_at.desc())
    sessions = session.exec(query).all()
    
    return [
        GradingDetailOut(
            id=s.id,
            session_uuid=s.session_uuid,
            title=s.title,
            status=s.status,
            submitted_at=s.submitted_at,
            student=s.student,
            total_marks=s.total_marks,
            score=s.score,
            answers=[]
        ) for s in sessions
    ]

@router.get("/{session_id}", response_model=GradingDetailOut)
def get_exam_for_grading(
    *,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user),
    session_id: int
):
    db_session = session.exec(
        select(ExamSession).options(
            selectinload(ExamSession.student),
            selectinload(ExamSession.answers)
        ).where(ExamSession.id == session_id)
    ).first()
    
    if not db_session:
        raise HTTPException(status_code=404, detail="Exam session not found")
        
    graded_answers_out = []
    for db_answer in db_session.answers:
        question = session.exec(
            select(Question).options(selectinload(Question.question_options)) # --- FIX ---
            .where(Question.id == db_answer.question_id)
        ).first()
        
        if not question:
            continue
            
        correct_opt_id = None
        if question.question_type == 'mcq':
            # --- FIX: Use question_options ---
            for opt in question.question_options:
                if opt.is_correct:
                    correct_opt_id = opt.id
                    break

        graded_answers_out.append(
            GradedAnswerOut(
                id=db_answer.id,
                question_id=question.id,
                question_text=question.text,
                mcq_answer_id=db_answer.mcq_answer_id,
                short_long_answer_text=db_answer.short_long_answer_text,
                model_answer=question.model_answer,
                model_options=[StudentQuestionOptionOut.model_validate(opt) for opt in question.question_options],
                correct_option_id=correct_opt_id,
                is_correct=db_answer.is_correct,
                awarded_marks=db_answer.awarded_marks,
                max_marks=question.marks
            )
        )
        
    return GradingDetailOut(
        id=db_session.id,
        session_uuid=db_session.session_uuid,
        title=db_session.title,
        status=db_session.status,
        submitted_at=db_session.submitted_at,
        student=db_session.student,
        total_marks=db_session.total_marks,
        score=db_session.score,
        answers=graded_answers_out
    )

@router.post("/grade-answer/{answer_id}", response_model=GradedAnswerOut)
def grade_single_answer(
    *,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user),
    answer_id: int,
    grade_in: GradeAnswerIn
):
    db_answer = session.get(ExamAnswer, answer_id)
    if not db_answer:
        raise HTTPException(status_code=404, detail="Answer not found")
        
    db_session = session.get(ExamSession, db_answer.session_id)
    question = session.get(Question, db_answer.question_id)
    if not db_session or not question:
        raise HTTPException(status_code=404, detail="Session or Question not found")

    db_answer.awarded_marks = grade_in.awarded_marks
    db_answer.is_correct = (grade_in.awarded_marks == question.marks)
    session.add(db_answer)
    session.commit()
    
    total_score = session.exec(
        select(func.sum(ExamAnswer.awarded_marks)).where(
            ExamAnswer.session_id == db_session.id,
            ExamAnswer.awarded_marks != None
        )
    ).one()
    
    db_session.score = total_score or 0
    
    pending_grades_count = session.exec(
        select(func.count(ExamAnswer.id)).where(
            ExamAnswer.session_id == db_session.id,
            ExamAnswer.awarded_marks == None
        )
    ).one()
    
    if pending_grades_count == 0:
        db_session.status = "graded"
        
    session.add(db_session)
    session.commit()
    session.refresh(db_answer)
    session.refresh(question) 
    
    correct_opt_id = None
    if question.question_type == 'mcq':
        # --- FIX: Use question_options ---
        # Reload options if not loaded
        if not question.question_options:
             session.refresh(question, ["question_options"])
        for opt in question.question_options:
            if opt.is_correct:
                correct_opt_id = opt.id
                break
                
    return GradedAnswerOut(
        id=db_answer.id,
        question_id=question.id,
        question_text=question.text,
        mcq_answer_id=db_answer.mcq_answer_id,
        short_long_answer_text=db_answer.short_long_answer_text,
        model_answer=question.model_answer,
        model_options=[StudentQuestionOptionOut.model_validate(opt) for opt in question.question_options],
        correct_option_id=correct_opt_id,
        is_correct=db_answer.is_correct,
        awarded_marks=db_answer.awarded_marks,
        max_marks=question.marks
    )