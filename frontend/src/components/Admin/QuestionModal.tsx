import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  Button,
  useToast,
  VStack,
  FormControl,
  FormLabel,
  Textarea,
  Box,
  FormErrorMessage,
  Text,
  Divider,
} from '@chakra-ui/react';
import { useForm, SubmitHandler, FormProvider, Controller, useWatch } from 'react-hook-form';
import ReactQuill from 'react-quill';
import api from '../../services/api';
import { Question, QuestionOptionCreate, QuestionCreate, ClassGrade } from '../../types';
import { useEffect, useRef } from 'react';
import QuestionFormFields from './QuestionFormFields';
import MCQOptionEditor from './MCQOptionEditor';

interface QuestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  existingQuestion: Question | null;
  classes: ClassGrade[];
}

export type QuestionFormInputs = {
  class_id: string; 
  subject_id: string;
  chapter_id: string;
  question_type: 'mcq' | 'short' | 'long';
  difficulty: 'easy' | 'medium' | 'hard';
  marks: number;
  text: string;
  explanation: string;
  model_answer: string;
  options: QuestionOptionCreate[];
};

// Quill editor modules
const quillModules = {
  toolbar: [
    [{ 'header': [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{'list': 'ordered'}, {'list': 'bullet'}],
    [{ 'script': 'sub'}, { 'script': 'super' }],
    ['link', 'image'],
    ['clean']
  ],
};

// --- NEW: Live Preview Component ---
const LivePreview = ({ content }: { content: string }) => {
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (previewRef.current && (window as any).MathJax) {
      // Clear previous content
      previewRef.current.innerHTML = content;
      // Tell MathJax to render the new content
      (window as any).MathJax.typesetPromise([previewRef.current]).catch((err: any) => console.log(err));
    }
  }, [content]);

  return (
    <Box mt={2}>
      <Text fontSize="xs" fontWeight="bold" color="gray.500" mb={1} textTransform="uppercase">Live Preview (Math/LaTeX):</Text>
      <Box 
        ref={previewRef}
        p={3} 
        bg="gray.50" 
        borderRadius="md" 
        border="1px dashed" 
        borderColor="gray.300"
        minH="40px"
        fontSize="sm"
        className="ql-editor" // Keeps styling consistent with Quill
      />
    </Box>
  );
};

const QuestionModal = ({
  isOpen,
  onClose,
  onSave,
  existingQuestion,
  classes,
}: QuestionModalProps) => {
  const toast = useToast();
  const isEditMode = !!existingQuestion;
  
  const methods = useForm<QuestionFormInputs>({
    defaultValues: {
      class_id: '',
      subject_id: '',
      chapter_id: '',
      question_type: 'mcq',
      difficulty: 'easy',
      marks: 1,
      text: '',
      explanation: '',
      model_answer: '',
      options: [
        { text: '', is_correct: true },
        { text: '', is_correct: false },
        { text: '', is_correct: false },
        { text: '', is_correct: false },
      ],
    },
  });

  const {
    handleSubmit,
    reset,
    watch,
    control,
    formState: { isSubmitting, errors },
  } = methods;

  const selectedQuestionType = watch('question_type');
  
  // Watch text for preview
  const currentText = useWatch({ control, name: 'text' }) || '';

  const getTextFromData = (textData: any): string => {
     try {
       if (typeof textData === 'string') {
         if (textData.startsWith('{') && textData.endsWith('}')) {
            const data = JSON.parse(textData);
            if (data?.ops) {
                return data.ops.map((op: any) => op.insert || '').join('');
            }
         }
         return textData;
       }
       return JSON.stringify(textData);
     } catch {
       return (textData || '').toString();
     }
  }

  useEffect(() => {
    if (isEditMode && existingQuestion) {
      reset({
        subject_id: existingQuestion.chapter.subject_id.toString(),
        chapter_id: existingQuestion.chapter_id.toString(),
        question_type: existingQuestion.question_type,
        difficulty: existingQuestion.difficulty,
        marks: existingQuestion.marks,
        text: getTextFromData(existingQuestion.text),
        explanation: existingQuestion.explanation || '',
        model_answer: existingQuestion.model_answer || '',
        options:
          existingQuestion.options.length > 0
            ? existingQuestion.options
            : methods.getValues('options'),
      });
    } else {
      reset(methods.formState.defaultValues);
    }
  }, [isOpen, isEditMode, existingQuestion, reset, methods]);

  const onSubmit: SubmitHandler<QuestionFormInputs> = async (data) => {
    const payload: Partial<QuestionCreate> = {
      chapter_id: parseInt(data.chapter_id, 10),
      question_type: data.question_type,
      difficulty: data.difficulty,
      marks: data.marks,
      text: data.text,
      explanation: data.explanation || undefined,
      tags: [],
    };
    if (data.question_type === 'mcq') {
      payload.options = data.options;
    } else {
      payload.model_answer = data.model_answer;
    }

    try {
      if (isEditMode && existingQuestion) {
        await api.patch(`/questions/${existingQuestion.id}`, payload);
      } else {
        await api.post('/questions/', payload as QuestionCreate);
      }

      toast({
        title: `Question ${isEditMode ? 'updated' : 'created'}.`,
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
      onSave();
      onClose();
    } catch (err: any) {
      toast({
        title: 'Error saving question',
        description: err.response?.data?.detail || 'An unknown error occurred',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="3xl" scrollBehavior="inside">
      <ModalOverlay />
      <FormProvider {...methods}>
        <ModalContent as="form" onSubmit={handleSubmit(onSubmit)}>
          <ModalHeader>
            {isEditMode ? 'Edit Question' : 'Add New Question'}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
             <VStack spacing={6}>
              <QuestionFormFields
                classes={classes}
                isEditMode={isEditMode}
              />
              
              {/* --- RICH TEXT EDITOR WITH PREVIEW --- */}
              <FormControl isInvalid={!!errors.text} isRequired>
                <FormLabel>Question Text (Use single $ for Math e.g. $E=mc^2$)</FormLabel>
                <Box bg="white" borderRadius="md" borderWidth="1px" borderColor="gray.200">
                  <Controller
                    name="text"
                    control={control}
                    rules={{ required: 'Question text is required' }}
                    render={({ field }) => (
                      <ReactQuill
                        theme="snow"
                        value={field.value}
                        onChange={field.onChange}
                        modules={quillModules}
                        placeholder="Type the question, add images, or format text..."
                      />
                    )}
                  />
                </Box>
                {/* PREVIEW BOX ADDED HERE */}
                <LivePreview content={currentText} />
                
                <FormErrorMessage>{errors.text?.message}</FormErrorMessage>
              </FormControl>
              {/* --- END EDITOR --- */}

              {selectedQuestionType === 'mcq' ? (
                <MCQOptionEditor />
              ) : (
                <QuestionFormFields.ModelAnswer />
              )}
              
              <QuestionFormFields.Explanation />
            </VStack>
          </ModalBody>

          <ModalFooter borderTopWidth="1px" borderColor="gray.100">
            <Button onClick={onClose} mr={3} variant="ghost">
              Cancel
            </Button>
            <Button colorScheme="brand" isLoading={isSubmitting} type="submit" shadow="sm">
              Save Question
            </Button>
          </ModalFooter>
        </ModalContent>
      </FormProvider>
    </Modal>
  );
};

export default QuestionModal;