
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Heading,
  Spinner,
  Center,
  Alert,
  AlertIcon,
  VStack,
  Text,
  Badge,
  Divider,
  HStack,
  FormControl,
  FormLabel,
  Input,
  Button,
  useToast,
  Textarea,
  Radio,
  RadioGroup,
} from '@chakra-ui/react';
import { CheckCircleIcon, CloseIcon } from '@chakra-ui/icons';
import api from '../../services/api';
import { GradingDetailOut, GradedAnswerOut } from '../../schemas/exam';

const GradingDetail = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const [exam, setExam] = useState<GradingDetailOut | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchExam = async () => {
    if (!sessionId) {
      setError('No session ID provided.');
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const response = await api.get(`/grading/${sessionId}`);
      setExam(response.data);
    } catch (err) {
      setError('Failed to load exam submission.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchExam();
  }, [sessionId]);

  const handleGradeUpdate = async (answerId: number, awarded_marks: number) => {
    try {
      await api.post(`/grading/grade-answer/${answerId}`, { awarded_marks });
      toast({
        title: 'Grade saved!',
        status: 'success',
        duration: 2000,
        isClosable: true,
      });
      // Refresh data to show new total score
      fetchExam();
    } catch (err) {
      toast({
        title: 'Error saving grade',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  if (isLoading) {
    return <Center p={10}><Spinner size="xl" /></Center>;
  }

  if (error || !exam) {
    return (
      <Alert status="error" maxW="lg">
        <AlertIcon /> {error || 'Exam not found.'}
      </Alert>
    );
  }

  return (
    <Box>
      <Button onClick={() => navigate('/admin/grading')} mb={4}>
        &larr; Back to List
      </Button>

      <VStack spacing={6} align="stretch">
        <Box bg="white" p={6} borderRadius="lg" shadow="sm">
          <Heading as="h1" size="lg">{exam.title}</Heading>
          <Text><strong>Student:</strong> {exam.student.email}</Text>
          <Text><strong>Status:</strong> <Badge colorScheme={exam.status === 'graded' ? 'green' : 'orange'}>{exam.status}</Badge></Text>
          <Heading as="h2" size="xl" color="brand.600" mt={4}>
            Score: {exam.score !== null ? `${exam.score} / ${exam.total_marks}` : 'Not Graded'}
          </Heading>
        </Box>

        {exam.answers.map((answer, index) => (
          <GradingAnswerCard
            key={answer.id}
            answer={answer}
            questionNumber={index + 1}
            onGradeUpdate={handleGradeUpdate}
          />
        ))}
      </VStack>
    </Box>
  );
};

// --- Single Answer Card Component ---
interface AnswerCardProps {
  answer: GradedAnswerOut;
  questionNumber: number;
  onGradeUpdate: (answerId: number, marks: number) => void;
}

const GradingAnswerCard = ({ answer, questionNumber, onGradeUpdate }: AnswerCardProps) => {
  const [marks, setMarks] = useState(answer.awarded_marks || 0);

  const isMCQ = answer.question_type === 'mcq';
  const isCorrect = answer.is_correct === true;

  return (
    <Box bg="white" p={6} borderRadius="lg" shadow="sm" borderWidth="1px">
      <HStack justify="space-between" mb={4}>
        <Heading as="h3" size="md">
          Q{questionNumber}. {answer.question_text.replace(/<[^>]+>/g, '')}
        </Heading>
        <Badge colorScheme={isMCQ && isCorrect ? 'green' : (isMCQ ? 'red' : 'blue')}>
          {answer.awarded_marks !== null ? `${answer.awarded_marks}` : 'N/A'} / {answer.max_marks} Marks
        </Badge>
      </HStack>
      <Divider mb={4} />

      {/* --- Student's Answer --- */}
      <Box mb={4}>
        <Heading as="h4" size="sm" color="gray.600">Student's Answer</Heading>
        {isMCQ ? (
          <RadioGroup value={answer.mcq_answer_id?.toString()} isDisabled>
            <VStack align="stretch" mt={2}>
              {answer.model_options.map((opt) => (
                <Radio key={opt.id} value={opt.id.toString()} colorScheme={
                  opt.id === answer.correct_option_id ? 'green' : (opt.id === answer.mcq_answer_id ? 'red' : 'gray')
                }>
                  <Text as={opt.id === answer.mcq_answer_id ? 'b' : 'span'}>{opt.text}</Text>
                  {opt.id === answer.correct_option_id && <CheckCircleIcon color="green.500" ml={2} />}
                  {opt.id === answer.mcq_answer_id && opt.id !== answer.correct_option_id && <CloseIcon color="red.500" ml={2} />}
                </Radio>
              ))}
            </VStack>
          </RadioGroup>
        ) : (
          <Textarea value={answer.short_long_answer_text || '(No answer provided)'} isReadOnly bg="gray.50" mt={2} />
        )}
      </Box>

      {/* --- Model Answer & Grading --- */}
      {!isMCQ && (
        <Box>
          <Divider mb={4} />
          <Heading as="h4" size="sm" color="gray.600">Model Answer</Heading>
          <Text bg="green.50" p={3} borderRadius="md" mt={2}>
            {answer.model_answer || '(No model answer provided)'}
          </Text>

          <FormControl mt={4} maxW="200px">
            <FormLabel>Award Marks</FormLabel>
            <HStack>
              <Input
                type="number"
                value={marks}
                onChange={(e) => setMarks(parseFloat(e.target.value))}
                max={answer.max_marks}
                min={0}
              />
              <Button colorScheme="brand" onClick={() => onGradeUpdate(answer.id, marks)}>
                Save
              </Button>
            </HStack>
          </FormControl>
        </Box>
      )}
    </Box>
  );
};

export default GradingDetail;