import json
from fastapi import APIRouter, Depends, HTTPException, status, File, UploadFile, Form
from sqlmodel import Session, select, func, SQLModel 
from typing import List, Any, Optional
import pandas as pd
import io

from app.db.database import get_session
from app.db.models import Question, QuestionOption, Chapter, User, Subject
from app.schemas.question import QuestionCreate, QuestionOut, QuestionUpdate, QuestionOptionCreate
from app.api.deps import get_current_user, get_current_admin_user
from app.core.llm_client import generate_questions
from app.services.syllabus_parser import extract_all_text_from_pdf

router = APIRouter()

# --- AI GENERATION ENDPOINT ---

class GenerationRequestIn(SQLModel):
    subject_name: str = "English Grade 9"
    class_id: int
    num_mcq: int = 10
    num_short: int = 5
    num_long: int = 2
    syllabus_file_path: str = "data/syllabus/english_grade9.pdf"


@router.post("/generate-from-pdf", response_model=dict, status_code=status.HTTP_201_CREATED)
async def generate_questions_from_pdf(
    *,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user), 
    request_data: GenerationRequestIn = Depends(),
    file: UploadFile = File(...)
):
    """Generates questions using the Gemini API based on the uploaded PDF."""
    if file and file.filename.endswith('.pdf'):
        temp_path = request_data.syllabus_file_path 
        try:
            content = await file.read()
            file.file.seek(0) 
            with open(temp_path, "wb") as f:
                f.write(content)
            text_chunks = extract_all_text_from_pdf(temp_path)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"PDF parsing failed: {e}")
    else:
        raise HTTPException(status_code=400, detail="Please upload a PDF file.")

    requirements = {
        "num_mcq": request_data.num_mcq,
        "num_short": request_data.num_short,
        "num_long": request_data.num_long,
    }
    
    try:
        llm_response = await generate_questions(text_chunks, requirements)
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"LLM generation failed: {e}")

    db_subject = session.exec(select(Subject).where(Subject.class_id == request_data.class_id)).first()
    if not db_subject:
         raise HTTPException(status_code=404, detail="Subject not found for this class.")
         
    db_chapter = session.exec(select(Chapter).where(Chapter.subject_id == db_subject.id)).first()
    if not db_chapter:
         raise HTTPException(status_code=404, detail="Chapter not found. Please create one chapter first.")

    created_count = 0
    for q_data in llm_response['questions']:
        try:
            question_in = {
                "chapter_id": db_chapter.id,
                "text": q_data['text'],
                "question_type": q_data['type'],
                "difficulty": q_data['difficulty'],
                "marks": q_data['marks'],
                "explanation": q_data.get('explanation'),
                "model_answer": None 
            }

            max_num = session.exec(select(func.max(Question.question_number)).where(Question.chapter_id == db_chapter.id)).one_or_none()
            new_question_number = (max_num or 0) + 1
            
            db_question = Question.model_validate(question_in, update={"question_number": new_question_number})
            session.add(db_question)
            session.commit()
            session.refresh(db_question)

            if q_data['type'] == 'mcq' and q_data.get('options'):
                 options = []
                 correct_answer_letter = q_data['answer']
                 
                 for letter, text in zip(['A', 'B', 'C', 'D'], q_data['options']):
                     options.append({
                         "text": text,
                         "is_correct": letter == correct_answer_letter
                     })
                 
                 for opt_in in options:
                     # Explicitly set question_id
                     db_option = QuestionOption.model_validate(opt_in, update={"question_id": db_question.id})
                     session.add(db_option)
                     
            session.commit()
            created_count += 1

        except Exception as e:
            session.rollback()
            print(f"Error saving question: {e}")
            continue

    return {"message": f"Successfully generated and saved {created_count} questions."}


# --- EXISTING CRUD ENDPOINTS ---

@router.post("/", response_model=QuestionOut, status_code=status.HTTP_201_CREATED)
def create_question(
    *,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user),
    question_in: QuestionCreate
):
    """Create a new question in the question bank."""
    chapter = session.get(Chapter, question_in.chapter_id)
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")

    max_num = session.exec(
        select(func.max(Question.question_number))
        .where(Question.chapter_id == question_in.chapter_id)
    ).one_or_none()
    
    new_question_number = (max_num or 0) + 1

    question_data = question_in.model_dump(exclude={"options"})
    db_question = Question.model_validate(question_data, update={"question_number": new_question_number})
    
    # --- FIX: Save question FIRST to generate ID ---
    session.add(db_question)
    session.commit()
    session.refresh(db_question)
    
    # Now save options with the question_id
    if question_in.question_type == 'mcq' and question_in.options:
        for option_in in question_in.options:
            db_option = QuestionOption.model_validate(
                option_in, 
                update={"question_id": db_question.id} # --- FIX: Explicitly link ID ---
            )
            session.add(db_option)
        
        session.commit()
        session.refresh(db_question)
            
    return db_question

@router.get("/", response_model=List[QuestionOut])
def read_questions(
    *,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user),
    skip: int = 0,
    limit: int = 100,
    subject_id: Optional[int] = None,
    chapter_id: Optional[int] = None
):
    """Retrieve questions from the question bank."""
    query = select(Question).order_by(Question.question_number)
    
    if chapter_id:
        query = query.where(Question.chapter_id == chapter_id)
    elif subject_id:
        query = query.join(Chapter).where(Chapter.subject_id == subject_id)
        
    query = query.offset(skip).limit(limit)
    questions = session.exec(query).all()
    # The response_model will automatically handle populating 'options' from 'question_options'
    # IF the Schema is configured correctly. See note in next step.
    return questions

@router.get("/{question_id}", response_model=QuestionOut)
def read_question(
    *,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user),
    question_id: int
):
    question = session.get(Question, question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    return question

@router.patch("/{question_id}", response_model=QuestionOut)
def update_question(
    *,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user),
    question_id: int,
    question_in: QuestionUpdate
):
    db_question = session.get(Question, question_id)
    if not db_question:
        raise HTTPException(status_code=404, detail="Question not found")

    question_data = question_in.model_dump(exclude_unset=True)

    if 'options' in question_data:
        # --- FIX: Use question_options ---
        for old_option in db_question.question_options:
            session.delete(old_option)
        
        new_options_data = question_data.pop('options', [])
        for opt in new_options_data:
             db_option = QuestionOption.model_validate(
                 opt,
                 update={"question_id": db_question.id}
             )
             session.add(db_option)
        
    for key, value in question_data.items():
        setattr(db_question, key, value)
    
    session.add(db_question)
    session.commit()
    session.refresh(db_question)
    return db_question

@router.delete("/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(
    *,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_admin_user),
    question_id: int
):
    question = session.get(Question, question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
        
    # --- FIX: Use question_options ---
    for option in question.question_options:
        session.delete(option)
    
    session.delete(question)
    session.commit()
    return