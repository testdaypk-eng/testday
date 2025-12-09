### File: frontend/src/schemas/exam.ts
// --- Shared Student-Facing Types ---

export interface StudentQuestionOptionOut {
  id: number;
  text: string;
}

export interface StudentQuestionOut {
  id: number;
  text: any; // Rich text
  question_type: 'mcq' | 'short' | 'long';
  marks: number;
  options: StudentQuestionOptionOut[];
}

export interface ExamTakeSessionOut {
  session_uuid: string;
  title: string;
  time_allowed_minutes: number;
  status: string;
  questions: StudentQuestionOut[];
}

export interface StudentAnswerIn {
  question_id: number;
  mcq_answer_id: number | null;
  short_long_answer_text: string | null;
}

// --- Shared Admin/Grading Types ---

export interface GradedAnswerOut {
  id: number;
  question_id: number;
  question_text: any;
  
  // Student's answer
  mcq_answer_id: number | null;
  short_long_answer_text: string | null;
  
  // Model answer
  model_answer: string | null;
  model_options: StudentQuestionOptionOut[];
  correct_option_id: number | null;

  // Grading
  is_correct: boolean | null;
  awarded_marks: number | null;
  max_marks: number;
}

export interface GradingDetailOut {
  id: number;
  session_uuid: string;
  title: string;
  status: string;
  submitted_at: string | null;
  student: {
    id: number;
    email: string;
    full_name: string | null;
  };
  total_marks: number;
  score: number | null;
  answers: GradedAnswerOut[];
}