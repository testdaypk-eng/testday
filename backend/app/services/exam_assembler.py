import random
import json
import re
from sqlmodel import Session, select
from sqlalchemy.orm import selectinload
from typing import List, Dict, Optional, Any
from datetime import datetime
import os

from app.db.models import Question, Subject, Chapter
from app.schemas.generation import GenerationRequest, QuestionRequest
from app.schemas.generation import PdfQuestion, PdfPaperMeta
from app.services import pdf_renderer

GENERATED_PAPERS_DIR = "data/generated_papers"

def _fetch_questions(
    session: Session,
    chapter_ids: List[int],
    q_type: str,
    q_request: Optional[QuestionRequest],
) -> List[Question]:
    if not q_request or q_request.count == 0:
        return []

    available_questions = session.exec(
        select(Question)
        .options(selectinload(Question.question_options))
        .where(Question.chapter_id.in_(chapter_ids))
        .where(Question.question_type == q_type)
    ).all()

    if len(available_questions) < q_request.count:
        return available_questions
    
    return random.sample(available_questions, q_request.count)

def clean_text(data: Any) -> str:
    """
    Strictly extracts text from Quill JSON to prevent raw code in PDF.
    """
    if data is None: return ""
    text = str(data).strip()

    # 1. Try to parse JSON (Quill format)
    if text.startswith('{') or text.startswith('['):
        try:
            # Handle potential double-stringification
            if text.startswith('"') and text.endswith('"'):
                 text = json.loads(text)
             
            parsed = json.loads(text)
            
            # Extract text from Quill 'ops'
            if isinstance(parsed, dict) and 'ops' in parsed:
                extracted = ""
                for op in parsed['ops']:
                    insert = op.get('insert', '')
                    # Basic formatting preservation for HTML
                    attributes = op.get('attributes', {})
                    if attributes.get('bold'): insert = f"<b>{insert}</b>"
                    if attributes.get('italic'): insert = f"<i>{insert}</i>"
                    extracted += insert
                return extracted.strip()
                
        except (json.JSONDecodeError, TypeError):
            pass

    # 2. Fallback: Clean raw string artifacts if parsing failed
    text = text.replace('{"ops":[{"insert":"', '').replace('"}]}', '')
    text = text.replace('\\n', '<br/>')
    text = text.strip('"')
    
    return text.strip()

async def assemble_exam_paper(
    session: Session, request: GenerationRequest
) -> Dict[str, Any]:
    
    db_mcqs = _fetch_questions(session, request.chapter_ids, "mcq", request.mcq_request)
    db_shorts = _fetch_questions(session, request.chapter_ids, "short", request.short_request)
    db_longs = _fetch_questions(session, request.chapter_ids, "long", request.long_request)

    if request.shuffle:
        random.shuffle(db_mcqs)
        random.shuffle(db_shorts)
        random.shuffle(db_longs)
    
    # Detect RTL from Subject Name
    subject = session.exec(
        select(Subject).options(selectinload(Subject.class_grade))
        .where(Subject.id == request.subject_id)
    ).first()
    
    subject_name = subject.name if subject else "Unknown"
    class_name = subject.class_grade.name if subject and subject.class_grade else ""
    
    # Flag for Template
    is_rtl = any(k in subject_name.lower() for k in ["urdu", "islam", "arabic"])

    def to_pdf_question(db_q, index):
        marks = 0
        if db_q.question_type == 'mcq' and request.mcq_request: marks = request.mcq_request.marks_per_question
        elif db_q.question_type == 'short' and request.short_request: marks = request.short_request.marks_per_question
        elif db_q.question_type == 'long' and request.long_request: marks = request.long_request.marks_per_question

        options_list = []
        if db_q.question_type == 'mcq':
            if db_q.question_options:
                # Just clean text, NO reshaping
                options_list = [clean_text(opt.text) for opt in db_q.question_options]
            while len(options_list) < 4:
                options_list.append("")

        answer_str = clean_text(db_q.model_answer)
        if db_q.question_type == 'mcq' and db_q.question_options:
            for j, opt in enumerate(db_q.question_options):
                if opt.is_correct:
                    answer_str = chr(65 + j)
                    break

        return PdfQuestion(
            id=str(index),
            type=db_q.question_type,
            chapter_id=str(db_q.chapter_id),
            difficulty=db_q.difficulty, 
            marks=marks,
            text=clean_text(db_q.text), # Clean Text
            options=options_list if db_q.question_type == 'mcq' else None,
            answer=answer_str,
            explanation=clean_text(db_q.explanation)
        )

    pdf_mcqs = []
    pdf_shorts = []
    pdf_longs = []
    
    counter = 1
    total_marks = 0
    
    for q in db_mcqs:
        pdf_mcqs.append(to_pdf_question(q, counter))
        total_marks += q.marks if request.mcq_request else 1
        counter += 1
    for q in db_shorts:
        pdf_shorts.append(to_pdf_question(q, counter))
        total_marks += q.marks if request.short_request else 1
        counter += 1
    for q in db_longs:
        pdf_longs.append(to_pdf_question(q, counter))
        total_marks += q.marks if request.long_request else 1
        counter += 1

    chapters = session.exec(select(Chapter).where(Chapter.id.in_(request.chapter_ids))).all()
    scope = f"(Chapters {', '.join(sorted(str(c.chapter_number) for c in chapters))})"

    # --- LOGIC: Custom Institute Name ---
    final_institute_name = request.institute_name.strip() if request.institute_name and request.institute_name.strip() else "BOARD OF INTERMEDIATE & SECONDARY EDUCATION"

    paper_meta = PdfPaperMeta(
        institute_name=final_institute_name, # Pass to template
        title=request.title,
        subject=f"{subject_name.upper()} - {class_name.upper()}",
        scope=scope,
        requested_by="Admin",
        total_marks=total_marks,
        time_allowed_minutes=request.time_allowed_minutes
    )
    
    template_data = {
        "meta": paper_meta,
        "mcqs": pdf_mcqs,
        "shorts": pdf_shorts,
        "longs": pdf_longs,
        "is_rtl": is_rtl # Pass flag to template
    }
    
    temp_paper_id = int(datetime.now().timestamp())
    base_filename = f"paper_{temp_paper_id}_{subject_name.replace(' ', '_')}"
    student_pdf_path = os.path.join(GENERATED_PAPERS_DIR, f"{base_filename}_student.pdf")
    teacher_pdf_path = os.path.join(GENERATED_PAPERS_DIR, f"{base_filename}_teacher.pdf")

    await pdf_renderer.render_paper_to_pdf("student_paper.html", template_data, student_pdf_path)
    await pdf_renderer.render_paper_to_pdf("teacher_paper.html", template_data, teacher_pdf_path)
    
    return {
        "paper_id": temp_paper_id,
        "title": paper_meta.title,
        "subject_name": paper_meta.subject,
        "total_marks": total_marks,
        "time_allowed_minutes": paper_meta.time_allowed_minutes,
        "student_pdf_url": f"/api/papers/download/{base_filename}_student.pdf",
        "teacher_pdf_url": f"/api/papers/download/{base_filename}_teacher.pdf",
    }