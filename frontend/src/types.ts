
// --- Class/Grade Type ---
export interface ClassGrade {
  id: number;
  name: string;
  description?: string;
  owner_id: number;
}

// --- Content Types ---
export interface Subject {
  id: number;
  name: string;
  class_id: number;
}

export interface Chapter {
  id: number;
  name: string;
  description?: string;
  subject_id: number;
  chapter_number: number; // --- ADDED ---
}

// --- Question Bank Types ---
export interface QuestionOption {
  id: number;
  text: string;
  is_correct: boolean;
}

export interface Question {
  id: number;
  question_number: number; // --- ADDED ---
  text: any; // Can be JSON (rich text)
  question_type: 'mcq' | 'short' | 'long';
  difficulty: 'easy' | 'medium' | 'hard';
  marks: number;
  tags: string[];
  explanation?: string;
  chapter_id: number;
  chapter: {
    id: number;
    name: string;
    chapter_number: number; // --- ADDED ---
    subject_id: number;
  };
  options: QuestionOption[];
  model_answer?: string;
}

// Type for CREATING a new option
export interface QuestionOptionCreate {
  text: string;
  is_correct: boolean;
}

// Type for CREATING a new question
export interface QuestionCreate {
  text: string;
  question_type: 'mcq' | 'short' | 'long';
  difficulty: 'easy' | 'medium' | 'hard';
  marks: number;
  tags: string[];
  explanation?: string;
  chapter_id: number;
  options?: QuestionOptionCreate[];
  model_answer?: string;
}