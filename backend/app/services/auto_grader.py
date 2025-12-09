### File: backend/app/services/auto_grader.py
from sqlmodel import Session
from app.db.models import ExamAnswer, QuestionOption, Question

def auto_grade_mcq(session: Session, answer: ExamAnswer):
    """
    Grades a single MCQ answer.
    This is called immediately upon submission.
    """
    if answer.question_id is None or answer.mcq_answer_id is None:
        answer.is_correct = False
        answer.awarded_marks = 0
        return

    # Get the correct option for this question
    correct_option = session.query(QuestionOption).where(
        QuestionOption.question_id == answer.question_id,
        QuestionOption.is_correct == True
    ).first()
    
    if not correct_option:
        # Question setup was bad, no correct answer defined
        answer.is_correct = False
        answer.awarded_marks = 0
        return
        
    # Get the question to find its marks
    question = session.get(Question, answer.question_id)
    max_marks = question.marks if question else 0

    if answer.mcq_answer_id == correct_option.id:
        answer.is_correct = True
        answer.awarded_marks = max_marks
    else:
        answer.is_correct = False
        answer.awarded_marks = 0