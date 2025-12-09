"""initial schema

Revision ID: 0001_initial_schema
Revises: 
Create Date: 2025-11-18 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import sqlmodel
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '0001_initial_schema'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Create User Table
    op.create_table('user',
        sa.Column('email', sa.String(length=255), nullable=False),
        sa.Column('full_name', sqlmodel.sql.sqltypes.AutoString(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.Column('is_admin', sa.Boolean(), nullable=False),
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('hashed_password', sqlmodel.sql.sqltypes.AutoString(), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_user_email'), 'user', ['email'], unique=True)

    # 2. Create ClassGrade Table
    op.create_table('classgrade',
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('description', sqlmodel.sql.sqltypes.AutoString(), nullable=True),
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('owner_id', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['owner_id'], ['user.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_classgrade_name'), 'classgrade', ['name'], unique=True)

    # 3. Create Subject Table
    op.create_table('subject',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('class_id', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['class_id'], ['classgrade.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_subject_name'), 'subject', ['name'], unique=False)

    # 4. Create Chapter Table
    op.create_table('chapter',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('description', sqlmodel.sql.sqltypes.AutoString(), nullable=True),
        sa.Column('chapter_number', sa.Integer(), nullable=False),
        sa.Column('subject_id', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['subject_id'], ['subject.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_chapter_chapter_number'), 'chapter', ['chapter_number'], unique=False)
    op.create_index(op.f('ix_chapter_name'), 'chapter', ['name'], unique=False)

    # 5. Create Question Table
    op.create_table('question',
        sa.Column('text', sa.Text(), nullable=True),
        sa.Column('question_type', sqlmodel.sql.sqltypes.AutoString(), nullable=False),
        sa.Column('difficulty', sqlmodel.sql.sqltypes.AutoString(), nullable=False),
        sa.Column('marks', sa.Integer(), nullable=False),
        sa.Column('tags', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('explanation', sqlmodel.sql.sqltypes.AutoString(), nullable=True),
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('question_number', sa.Integer(), nullable=False),
        sa.Column('chapter_id', sa.Integer(), nullable=False),
        sa.Column('model_answer', sa.UnicodeText(), nullable=True),
        sa.ForeignKeyConstraint(['chapter_id'], ['chapter.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_question_difficulty'), 'question', ['difficulty'], unique=False)
    op.create_index(op.f('ix_question_question_number'), 'question', ['question_number'], unique=False)
    op.create_index(op.f('ix_question_question_type'), 'question', ['question_type'], unique=False)

    # 6. Create QuestionOption Table
    op.create_table('questionoption',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('text', sa.UnicodeText(), nullable=True),
        sa.Column('is_correct', sa.Boolean(), nullable=False),
        sa.Column('question_id', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['question_id'], ['question.id'], ),
        sa.PrimaryKeyConstraint('id')
    )

    # 7. Create ExamSession Table
    op.create_table('exam_session',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_uuid', sqlmodel.sql.sqltypes.AutoString(), nullable=False),
        sa.Column('title', sqlmodel.sql.sqltypes.AutoString(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('started_at', sa.DateTime(), nullable=True),
        sa.Column('submitted_at', sa.DateTime(), nullable=True),
        sa.Column('status', sqlmodel.sql.sqltypes.AutoString(), nullable=False),
        sa.Column('total_marks', sa.Integer(), nullable=False),
        sa.Column('score', sa.Float(), nullable=True),
        sa.Column('time_allowed_minutes', sa.Integer(), nullable=False),
        sa.Column('student_id', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['student_id'], ['user.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_exam_session_session_uuid'), 'exam_session', ['session_uuid'], unique=True)
    op.create_index(op.f('ix_exam_session_status'), 'exam_session', ['status'], unique=False)

    # 8. Create ExamAnswer Table
    op.create_table('exam_answer',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), nullable=False),
        sa.Column('question_id', sa.Integer(), nullable=False),
        sa.Column('mcq_answer_id', sa.Integer(), nullable=True),
        sa.Column('short_long_answer_text', sqlmodel.sql.sqltypes.AutoString(), nullable=True),
        sa.Column('is_correct', sa.Boolean(), nullable=True),
        sa.Column('awarded_marks', sa.Float(), nullable=True),
        sa.ForeignKeyConstraint(['mcq_answer_id'], ['questionoption.id'], ),
        sa.ForeignKeyConstraint(['question_id'], ['question.id'], ),
        sa.ForeignKeyConstraint(['session_id'], ['exam_session.id'], ),
        sa.PrimaryKeyConstraint('id')
    )


def downgrade() -> None:
    op.drop_table('exam_answer')
    op.drop_index(op.f('ix_exam_session_status'), table_name='exam_session')
    op.drop_index(op.f('ix_exam_session_session_uuid'), table_name='exam_session')
    op.drop_table('exam_session')
    op.drop_table('questionoption')
    op.drop_index(op.f('ix_question_question_type'), table_name='question')
    op.drop_index(op.f('ix_question_question_number'), table_name='question')
    op.drop_index(op.f('ix_question_difficulty'), table_name='question')
    op.drop_table('question')
    op.drop_index(op.f('ix_chapter_name'), table_name='chapter')
    op.drop_index(op.f('ix_chapter_chapter_number'), table_name='chapter')
    op.drop_table('chapter')
    op.drop_index(op.f('ix_subject_name'), table_name='subject')
    op.drop_table('subject')
    op.drop_index(op.f('ix_classgrade_name'), table_name='classgrade')
    op.drop_table('classgrade')
    op.drop_index(op.f('ix_user_email'), table_name='user')
    op.drop_table('user')