
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Heading,
  Text,
  Button,
  VStack,
  HStack,
  Radio,
  RadioGroup,
  Textarea,
  Spinner,
  Center,
  Alert,
  AlertIcon,
  Progress,
  Container,
} from '@chakra-ui/react';
import api from '../services/api';
// --- FIX: Import from shared schema file ---
import { StudentQuestionOut } from '../schemas/exam'; 
// --- END FIX ---

// --- Local Types ---
interface ExamData {
  session_uuid: string;
  title: string;
  time_allowed_minutes: number;
  questions: StudentQuestionOut[];
}

interface StudentAnswer {
  question_id: number;
  mcq_answer_id: number | null;
  short_long_answer_text: string | null;
}

// --- Component ---
const ExamTaker = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();

  const [exam, setExam] = useState<ExamData | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<StudentAnswer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFinished, setIsFinished] = useState(false);

  // --- Fetch Exam Data ---
  useEffect(() => {
    if (!sessionId) {
      setError('No exam session ID provided.');
      setIsLoading(false);
      return;
    }

    const fetchExam = async () => {
      try {
        const response = await api.get(`/exam/${sessionId}`);
        setExam(response.data);
        // Initialize empty answers
        const emptyAnswers = response.data.questions.map((q: StudentQuestionOut) => ({
          question_id: q.id,
          mcq_answer_id: null,
          short_long_answer_text: null,
        }));
        setAnswers(emptyAnswers);
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to load exam.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchExam();
  }, [sessionId]);

  // --- Event Handlers ---

  const handleAnswerChange = (value: string | number) => {
    const newAnswers = [...answers];
    const currentQuestion = exam!.questions[currentQuestionIndex];
    
    if (currentQuestion.question_type === 'mcq') {
      newAnswers[currentQuestionIndex].mcq_answer_id = Number(value);
    } else {
      newAnswers[currentQuestionIndex].short_long_answer_text = String(value);
    }
    setAnswers(newAnswers);
  };

  const goToNext = () => {
    if (exam && currentQuestionIndex < exam.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const goToPrev = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleSubmit = async () => {
    if (!window.confirm('Are you sure you want to submit your exam?')) return;
    
    setIsSubmitting(true);
    setError(null);
    try {
      await api.post(`/exam/${sessionId}/submit`, { answers: answers });
      setIsFinished(true); // Show success screen
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to submit exam.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Render Logic (remains the same) ---

  if (isLoading) {
    return <Center minH="100vh"><Spinner size="xl" /></Center>;
  }

  if (error) {
    return (
      <Center minH="100vh">
        <Alert status="error" maxW="lg">
          <AlertIcon /> {error}
        </Alert>
      </Center>
    );
  }

  if (isFinished) {
    return (
      <Center minH="100vh">
        <VStack spacing={6}>
          <Heading as="h1" size="lg">Thank You!</Heading>
          <Text fontSize="xl">Your exam has been submitted successfully.</Text>
          <Button colorScheme="brand" onClick={() => navigate('/login')}>
            Close
          </Button>
        </VStack>
      </Center>
    );
  }

  if (!exam) {
    return <Center minH="100vh"><Text>No exam data found.</Text></Center>;
  }

  const currentQuestion = exam.questions[currentQuestionIndex];
  const currentAnswer = answers[currentQuestionIndex];
  const progressPercent = ((currentQuestionIndex + 1) / exam.questions.length) * 100;

  return (
    <Container maxW="container.md" py={12}>
      <Box bg="white" p={8} borderRadius="lg" shadow="md">
        <Heading as="h1" size="lg" mb={2}>{exam.title}</Heading>
        <Text fontSize="md" color="gray.500" mb={6}>
          Question {currentQuestionIndex + 1} of {exam.questions.length}
        </Text>
        <Progress value={progressPercent} size="sm" colorScheme="brand" mb={8} />

        {/* --- Question Content --- */}
        <VStack spacing={6} align="stretch">
          <Box>
            <HStack justify="space-between" mb={2}>
              <Text fontWeight="bold" fontSize="lg">
                {currentQuestion.text.replace(/<[^>]+>/g, '')} {/* Basic strip tags */}
              </Text>
              <Text fontWeight="bold" color="gray.600">
                ({currentQuestion.marks} Marks)
              </Text>
            </HStack>
          </Box>
          
          {/* --- Answer Area --- */}
          {currentQuestion.question_type === 'mcq' && (
            <RadioGroup
              onChange={handleAnswerChange}
              value={currentAnswer.mcq_answer_id?.toString()}
            >
              <VStack align="stretch" spacing={4}>
                {currentQuestion.options.map((opt) => (
                  <Radio key={opt.id} value={opt.id.toString()} size="lg">
                    {opt.text}
                  </Radio>
                ))}
              </VStack>
            </RadioGroup>
          )}
          
          {(currentQuestion.question_type === 'short' || currentQuestion.question_type === 'long') && (
            <Textarea
              placeholder="Type your answer here..."
              rows={10}
              value={currentAnswer.short_long_answer_text || ''}
              onChange={(e) => handleAnswerChange(e.target.value)}
            />
          )}
        </VStack>

        {/* --- Navigation --- */}
        <HStack justify="space-between" mt={10}>
          <Button onClick={goToPrev} disabled={currentQuestionIndex === 0}>
            Previous
          </Button>
          
          {currentQuestionIndex === exam.questions.length - 1 ? (
            <Button
              colorScheme="brand"
              onClick={handleSubmit}
              isLoading={isSubmitting}
            >
              Submit Exam
            </Button>
          ) : (
            <Button colorScheme="brand" onClick={goToNext}>
              Next
            </Button>
          )}
        </HStack>
      </Box>
    </Container>
  );
};

export default ExamTaker;