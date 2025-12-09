import { useState, useEffect } from 'react';
import {
  FormControl,
  FormLabel,
  Input,
  Select,
  SimpleGrid,
  Textarea,
  FormErrorMessage,
} from '@chakra-ui/react';
import { useFormContext } from 'react-hook-form';
import api from '../../services/api';
import { Chapter, Subject, ClassGrade } from '../../types';
import { QuestionFormInputs } from './QuestionModal';

interface QuestionFormFieldsProps {
  classes: ClassGrade[];
  isEditMode: boolean;
}

const QuestionFormFields = ({ classes, isEditMode }: QuestionFormFieldsProps) => {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<QuestionFormInputs>();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  
  const selectedClass = watch('class_id');
  const selectedSubject = watch('subject_id');

  // Fetch subjects when the selected class changes
  useEffect(() => {
    const fetchSubjects = async () => {
      if (selectedClass) {
        setSubjects([]);
        setChapters([]);
        if (!isEditMode) {
          setValue('subject_id', '');
          setValue('chapter_id', '');
        }
        try {
          const response = await api.get(`/subjects/by_class/${selectedClass}`);
          setSubjects(response.data);
        } catch (e) {
          console.error('Failed to load subjects');
          setSubjects([]);
        }
      } else {
        setSubjects([]);
        setChapters([]);
      }
    };
    fetchSubjects();
  }, [selectedClass, setValue, isEditMode]);

  // Fetch chapters when the selected subject changes
  useEffect(() => {
    const fetchChapters = async () => {
      if (selectedSubject) {
        setChapters([]);
        if (!isEditMode) {
          setValue('chapter_id', '');
        }
        try {
          const response = await api.get(`/chapters/by_subject/${selectedSubject}`);
          setChapters(response.data);
        } catch (e) {
          console.error('Failed to load chapters');
          setChapters([]);
        }
      } else {
        setChapters([]);
      }
    };
    fetchChapters();
  }, [selectedSubject, setValue, isEditMode]);


  return (
    <>
      <SimpleGrid columns={3} spacing={4} w="100%">
        <FormControl isInvalid={!!errors.class_id} isRequired>
          <FormLabel>Class</FormLabel>
          <Select placeholder="Select class" {...register('class_id', { required: true })}>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </FormControl>

        <FormControl isInvalid={!!errors.subject_id} isRequired>
          <FormLabel>Subject</FormLabel>
          <Select
            placeholder="Select subject"
            {...register('subject_id', { required: true })}
            disabled={!selectedClass}
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
        </FormControl>

        <FormControl isInvalid={!!errors.chapter_id} isRequired>
          <FormLabel>Chapter</FormLabel>
          <Select
            placeholder="Select chapter"
            {...register('chapter_id', { required: true })}
            disabled={!selectedSubject}
          >
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>Ch. {c.chapter_number}: {c.name}</option>
            ))}
          </Select>
        </FormControl>
      </SimpleGrid>

      <SimpleGrid columns={2} spacing={4} w="100%">
        <FormControl isInvalid={!!errors.question_type} isRequired>
          <FormLabel>Question Type</FormLabel>
          <Select {...register('question_type', { required: true })}>
            <option value="mcq">Multiple Choice</option>
            <option value="short">Short Answer</option>
            <option value="long">Long Answer</option>
          </Select>
        </FormControl>
        
        <FormControl isInvalid={!!errors.difficulty} isRequired>
          <FormLabel>Difficulty</FormLabel>
          <Select {...register('difficulty', { required: true })}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </Select>
        </FormControl>
        
        <FormControl isInvalid={!!errors.marks} isRequired>
          <FormLabel>Marks</FormLabel>
          <Input
            type="number"
            {...register('marks', {
              required: 'Marks are required',
              valueAsNumber: true,
              min: { value: 1, message: 'Marks must be at least 1' },
            })}
          />
          <FormErrorMessage>{errors.marks?.message}</FormErrorMessage>
        </FormControl>
      </SimpleGrid>
    </>
  );
};

// --- Sub-Components for ModelAnswer and Explanation ---

const ModelAnswer = () => {
  const { register, formState: { errors } } = useFormContext<QuestionFormInputs>();
  return (
    // --- FIX: Removed isRequired and the validation rule ---
    <FormControl isInvalid={!!errors.model_answer}>
      <FormLabel>Model Answer (Optional)</FormLabel>
      <Textarea
        placeholder="Enter model answer (optional)..."
        {...register('model_answer')} 
        rows={5}
      />
      <FormErrorMessage>{errors.model_answer?.message}</FormErrorMessage>
    </FormControl>
    // --- END FIX ---
  );
};

const Explanation = () => {
  const { register } = useFormContext<QuestionFormInputs>();
  return (
    <FormControl>
      <FormLabel>Explanation / Marking Points (Optional)</FormLabel>
      <Textarea
        placeholder="Enter explanation for MCQ or marking points..."
        {...register('explanation')}
      />
    </FormControl>
  );
};

QuestionFormFields.ModelAnswer = ModelAnswer;
QuestionFormFields.Explanation = Explanation;

export default QuestionFormFields;