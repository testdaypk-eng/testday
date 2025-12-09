import { useState, useEffect } from 'react';
import {
  Box, Heading, Button, Flex, useDisclosure, 
  // Spinner, <-- Removed
  Skeleton, Stack, // <-- Added
  Center, Alert, AlertIcon, HStack, Select,
  Grid, GridItem, FormControl, FormLabel, Card, CardBody, Spacer, Container, Icon
} from '@chakra-ui/react';
import { AddIcon } from '@chakra-ui/icons';
import { FiUpload, FiFileText, FiArrowLeft } from 'react-icons/fi';
import api from '../../services/api';
import { Subject, Chapter, Question, ClassGrade } from '../../types';
import QuestionList from '../../components/Admin/QuestionList';
import QuestionModal from '../../components/Admin/QuestionModal';
import QuestionUploadModal from '../../components/Admin/QuestionUploadModal';
import { useNavigate } from 'react-router-dom';

const QuestionBank = () => {
  const navigate = useNavigate();
  // Data state
  const [classes, setClasses] = useState<ClassGrade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  // Filter state
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedChapter, setSelectedChapter] = useState('');
  // UI state
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);

  // Modal Hooks
  const { 
    isOpen: isAddModalOpen, 
    onOpen: onAddModalOpen, 
    onClose: onAddModalClose 
  } = useDisclosure();
  const { 
    isOpen: isUploadModalOpen, 
    onOpen: onUploadModalOpen, 
    onClose: onUploadModalClose 
  } = useDisclosure();

  // --- Data Fetching ---
  const fetchClasses = async () => {
    try {
      const res = await api.get('/classes/');
      setClasses(res.data);
    } catch (e) {
      setError('Failed to load classes');
    }
  };

  const fetchQuestions = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (selectedChapter) {
        params.append('chapter_id', selectedChapter);
      } else if (selectedSubject) {
        params.append('subject_id', selectedSubject);
      }
      
      const response = await api.get('/questions/', { params });
      setQuestions(response.data);
    } catch (err) {
      setError('Failed to fetch questions. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses().then(() => {
      fetchQuestions();
    });
  }, []);
  
  useEffect(() => {
    const fetchSubjects = async () => {
      if (selectedClass) {
        setSubjects([]);
        setChapters([]);
        setSelectedSubject('');
        setSelectedChapter('');
        try {
          const response = await api.get(`/subjects/by_class/${selectedClass}`);
          setSubjects(response.data);
        } catch (e) {
          setError('Failed to load subjects for selected class');
        }
      } else {
        setSubjects([]);
        setChapters([]);
        setSelectedSubject('');
        setSelectedChapter('');
      }
    };
    fetchSubjects();
  }, [selectedClass]);

  useEffect(() => {
    const fetchChapters = async () => {
      if (selectedSubject) {
        setChapters([]);
        setSelectedChapter('');
        try {
          const response = await api.get(`/chapters/by_subject/${selectedSubject}`);
          setChapters(response.data);
        } catch (e) {
          setError('Failed to load chapters for selected subject');
        }
      } else {
        setChapters([]);
        setSelectedChapter('');
      }
    };
    fetchChapters();
  }, [selectedSubject]);

  useEffect(() => {
    fetchQuestions();
  }, [selectedClass, selectedSubject, selectedChapter]);

  const handleAddClick = () => {
    setEditingQuestion(null);
    onAddModalOpen();
  };

  const handleEditClick = (question: Question) => {
    setEditingQuestion(question);
    onAddModalOpen();
  };

  const handleDelete = async (questionId: number) => {
    if (!window.confirm('Are you sure you want to delete this question?')) return;
    try {
      await api.delete(`/questions/${questionId}`);
      fetchQuestions();
    } catch (err) {
      setError('Failed to delete question.');
    }
  };

  return (
    <Box minH="100vh" bg="brand.50" py={8} px={{ base: 2, md: 4 }}>
      <Container maxW="6xl">
          
        {/* --- Header --- */}
        <Flex 
            direction={{ base: 'column', md: 'row' }} 
            align={{ base: 'stretch', md: 'center' }}
            mb={8} bg="white" p={4} borderRadius="xl" shadow="sm" gap={4}
        >
             <HStack spacing={3} justify={{ base: 'center', md: 'flex-start' }}>
                 <Box p={2} bg="brand.50" borderRadius="lg">
                     <Icon as={FiFileText} w={6} h={6} color="brand.600" />
                 </Box>
                 <Heading size="md" color="brand.800">Question Bank</Heading>
             </HStack>
             
             <Spacer display={{ base: 'none', md: 'block' }} />
             
             <Stack direction={{ base: 'column', sm: 'row' }} spacing={4}>
                <Button leftIcon={<Icon as={FiArrowLeft} />} variant="ghost" onClick={() => navigate('/admin')}>
                    Back
                </Button>
                <Button leftIcon={<FiUpload />} colorScheme="gray" variant="outline" onClick={onUploadModalOpen}>
                    Upload CSV
                </Button>
                <Button leftIcon={<AddIcon />} colorScheme="brand" onClick={handleAddClick} shadow="sm">
                    Add Question
                </Button>
             </Stack>
        </Flex>

        {/* --- Filters Card --- */}
        <Card variant="outline" shadow="md" borderRadius="2xl" mb={8} bg="white" border="none">
            <CardBody>
            <Grid templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }} gap={6}>
                <GridItem>
                <FormControl>
                    <FormLabel fontWeight="bold" color="gray.600" fontSize="xs" textTransform="uppercase" letterSpacing="wide">1. Filter by Class</FormLabel>
                    <Select
                    placeholder="All Classes"
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    bg="gray.50"
                    size="lg"
                    >
                    {classes.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                    </Select>
                </FormControl>
                </GridItem>
                <GridItem>
                <FormControl>
                    <FormLabel fontWeight="bold" color="gray.600" fontSize="xs" textTransform="uppercase" letterSpacing="wide">2. Filter by Subject</FormLabel>
                    <Select
                    placeholder="All Subjects"
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    disabled={!selectedClass}
                    bg="gray.50"
                    size="lg"
                    >
                    {subjects.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                    </Select>
                </FormControl>
                </GridItem>
                <GridItem>
                <FormControl>
                    <FormLabel fontWeight="bold" color="gray.600" fontSize="xs" textTransform="uppercase" letterSpacing="wide">3. Filter by Chapter</FormLabel>
                    <Select
                    placeholder="All Chapters"
                    value={selectedChapter}
                    onChange={(e) => setSelectedChapter(e.target.value)}
                    disabled={!selectedSubject}
                    bg="gray.50"
                    size="lg"
                    >
                    {chapters.map((c) => (
                        <option key={c.id} value={c.id}>Ch. {c.chapter_number}: {c.name}</option>
                    ))}
                    </Select>
                </FormControl>
                </GridItem>
            </Grid>
            </CardBody>
        </Card>

        {/* --- Error Alert --- */}
        {error && (
            <Alert status="error" mb={6} borderRadius="lg" shadow="sm">
            <AlertIcon /> {error}
            </Alert>
        )}

        {/* --- SKELETON LOADING HERE --- */}
        {isLoading ? (
            <Box bg="white" borderRadius="2xl" shadow="xl" overflow="hidden" p={0}>
                <Box bg="brand.600" h="6px" w="100%" />
                <Stack spacing={4} p={6}>
                    {/* Header Skeleton */}
                    <Skeleton height="40px" width="100%" borderRadius="md" />
                    {/* Rows Skeletons */}
                    {[1, 2, 3, 4, 5].map((i) => (
                        <Skeleton key={i} height="60px" width="100%" borderRadius="md" />
                    ))}
                </Stack>
            </Box>
        ) : (
            <Box bg="white" borderRadius="2xl" shadow="xl" overflow="hidden">
                <Box bg="brand.600" h="6px" w="100%" />
                <Box overflowX="auto">
                    <QuestionList
                        questions={questions}
                        onEdit={handleEditClick}
                        onDelete={handleDelete}
                    />
                </Box>
            </Box>
        )}

        <QuestionModal
            isOpen={isAddModalOpen}
            onClose={onAddModalClose}
            onSave={fetchQuestions}
            existingQuestion={editingQuestion}
            classes={classes} 
        />
        <QuestionUploadModal
            isOpen={isUploadModalOpen}
            onClose={onUploadModalClose}
            onUploadSuccess={fetchQuestions}
            subjects={subjects}
            chapters={chapters}
            selectedSubjectId={selectedSubject}
            selectedChapterId={selectedChapter}
        />
      </Container>
    </Box>
  );
};

export default QuestionBank;