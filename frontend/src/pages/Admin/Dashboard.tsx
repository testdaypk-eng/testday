import { useState, useEffect } from 'react';
import {
  Box,
  Heading,
  useToast,
  Button,
  FormControl,
  FormLabel,
  Input,
  Select,
  Checkbox,
  VStack,
  HStack,
  Stack, 
  Spinner,
  Alert,
  AlertIcon,
  Collapse,
  Card,
  CardHeader,
  CardBody,
  Divider,
  SimpleGrid,
  Container,
  Text,
  Icon,
  Flex,
  Spacer,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
} from '@chakra-ui/react';
import { useForm, SubmitHandler, UseFormGetValues } from 'react-hook-form';
import api from '../../services/api';
import { Subject, Chapter, ClassGrade } from '../../types';
import ExamPaperDisplay from '../../components/Admin/ExamPaperDisplay';
import { FiExternalLink, FiHome, FiUser, FiFileText, FiLayers, FiBookOpen, FiCheckSquare } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import QRCode from 'react-qr-code'; // Ensure you installed this

// --- Types ---
interface GenerationFormInputs {
  title: string;
  institute_name: string; // NEW
  class_id: string;
  subject_id: string;
  chapter_ids: string[];
  time_allowed_minutes: number;
  shuffle: boolean;
  use_mcq: boolean;
  mcq_count: number;
  mcq_marks: number;
  use_short: boolean;
  short_count: number;
  short_marks: number;
  use_long: boolean;
  long_count: number;
  long_marks: number;
}

interface GeneratedPaper {
  paper_id: number;
  title: string;
  subject_name: string;
  total_marks: number;
  time_allowed_minutes: number;
  student_pdf_url: string;
  teacher_pdf_url: string;
}

const Dashboard = () => {
  const navigate = useNavigate();
  
  const methods = useForm<GenerationFormInputs>({
    defaultValues: {
      title: "Mid-Term Examination",
      institute_name: "", // Default empty
      time_allowed_minutes: 90,
      shuffle: false,
      use_mcq: true,
      mcq_count: 10,
      mcq_marks: 1,
      use_short: true,
      short_count: 5,
      short_marks: 5,
      use_long: true,
      long_count: 2,
      long_marks: 10,
    }
  });
  const { register, handleSubmit, watch, setValue, getValues, formState: { errors } } = methods;

  const toast = useToast();
  const [classes, setClasses] = useState<ClassGrade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [generatedPaper, setGeneratedPaper] = useState<GeneratedPaper | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const selectedClass = watch('class_id');
  const selectedSubject = watch('subject_id');
  const useMCQ = watch('use_mcq');
  const useShort = watch('use_short');
  const useLong = watch('use_long');

  // --- Data Fetching ---
  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const response = await api.get('/classes/');
        setClasses(response.data);
      } catch (e) {
        setError('Failed to load classes.');
      }
    };
    fetchClasses();
  }, []);

  useEffect(() => {
    const fetchSubjects = async () => {
      if (selectedClass) {
        setSubjects([]); setChapters([]); setValue('subject_id', ''); setValue('chapter_ids', []);
        try { const response = await api.get(`/subjects/by_class/${selectedClass}`); setSubjects(response.data); } catch (e) { setError('Failed to load subjects.'); }
      } else { setSubjects([]); setChapters([]); }
    };
    fetchSubjects();
  }, [selectedClass, setValue]);

  useEffect(() => {
    const fetchChapters = async () => {
      if (selectedSubject) {
        setChapters([]); setValue('chapter_ids', []);
        try { const response = await api.get(`/chapters/by_subject/${selectedSubject}`); setChapters(response.data); } catch (e) { setError('Failed to load chapters.'); }
      } else { setChapters([]); }
    };
    fetchChapters();
  }, [selectedSubject, setValue]);

  // --- Submit ---
  const onSubmit: SubmitHandler<GenerationFormInputs> = async (data) => {
    setIsLoading(true); setError(null); setGeneratedPaper(null);
    const payload = {
      title: data.title,
      institute_name: data.institute_name, // SEND NEW FIELD
      subject_id: parseInt(data.subject_id, 10),
      chapter_ids: data.chapter_ids.map(id => parseInt(id, 10)),
      time_allowed_minutes: data.time_allowed_minutes,
      shuffle: data.shuffle,
      mcq_request: data.use_mcq ? { count: data.mcq_count, marks_per_question: data.mcq_marks } : null,
      short_request: data.use_short ? { count: data.short_count, marks_per_question: data.short_marks } : null,
      long_request: data.use_long ? { count: data.long_count, marks_per_question: data.long_marks } : null,
    };
    try {
      const response = await api.post('/generate/pdf', payload);
      setGeneratedPaper(response.data);
      toast({ title: 'Paper Generated!', description: 'Files ready. QR Code generated.', status: 'success', duration: 3000 });
    } catch (err: any) {
      setError(err.response?.data?.detail || 'An unknown error occurred.');
      toast({ title: 'Generation Failed', status: 'error', duration: 5000 });
    } finally { setIsLoading(false); }
  };

  const handleGenerateLiveTest = (getValues: UseFormGetValues<GenerationFormInputs>) => {
      const data = getValues();
      if (!data.class_id || !data.subject_id) { toast({title: "Please select Class and Subject.", status: "warning"}); return; }
      navigate(`/test?classId=${data.class_id}&subjectId=${data.subject_id}`);
  }

  // --- QR Link Construction ---
  const liveTestLink = generatedPaper && selectedClass && selectedSubject 
    ? `${window.location.origin}/test?classId=${selectedClass}&subjectId=${selectedSubject}` 
    : "";

  return (
    <Box minH="100vh" bg="brand.50" py={8} px={{ base: 2, md: 4 }}>
      <Container maxW="5xl">
        
        {/* Header */}
        <Flex direction={{ base: 'column', md: 'row' }} align={{ base: 'stretch', md: 'center' }} mb={8} bg="white" p={4} borderRadius="xl" shadow="sm" gap={4}>
             <HStack spacing={2} justify={{ base: 'center', md: 'flex-start' }}>
                 <Icon as={FiFileText} w={6} h={6} color="brand.600" />
                 <Heading size="md" color="brand.800">Exam Generator</Heading>
             </HStack>
             <Spacer display={{ base: 'none', md: 'block' }} />
             <HStack spacing={3} justify={{ base: 'center', md: 'flex-end' }}>
                 <Button leftIcon={<Icon as={FiHome} />} variant="ghost" onClick={() => navigate('/')} size="sm">Home</Button>
                 <Button leftIcon={<Icon as={FiUser} />} variant="ghost" colorScheme="blue" onClick={() => navigate('/test')} size="sm">Student Portal</Button>
             </HStack>
        </Flex>

        {/* Removed Stats Cards as per request */}

        {/* Main Generator Card */}
        <Card as="form" onSubmit={handleSubmit(onSubmit)} borderRadius="2xl" shadow="xl" bg="white" overflow="hidden">
          <Box bg="brand.600" h="6px" w="100%" />
          <CardHeader pb={0}>
             <Heading size="lg" color="gray.700" mb={1}>Create New Exam</Heading>
            <Text color="gray.500">Configure your paper details and question distribution below.</Text>
          </CardHeader>

          <CardBody py={8}>
            <VStack spacing={8} align="stretch">
              
              {/* 1. Paper Details */}
              <Box>
                  <Heading size="sm" textTransform="uppercase" color="gray.400" mb={4} letterSpacing="wide">1. Paper Details</Heading>
                  <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
                      {/* INSTITUTE NAME (New) */}
                      <FormControl gridColumn={{ md: "span 2" }}>
                        <FormLabel fontWeight="600" color="gray.600">Institute Name (Optional)</FormLabel>
                        <Input placeholder="e.g. Ali Coaching Centre" {...register('institute_name')} bg="gray.50" />
                      </FormControl>

                      <FormControl isInvalid={!!errors.title} isRequired gridColumn={{ md: "span 2" }}>
                        <FormLabel fontWeight="600" color="gray.600">Paper Title</FormLabel>
                        <Input {...register('title', { required: 'Title is required' })} bg="gray.50" />
                      </FormControl>
                      <FormControl isInvalid={!!errors.time_allowed_minutes} isRequired>
                        <FormLabel fontWeight="600" color="gray.600">Time (Minutes)</FormLabel>
                        <Input type="number" {...register('time_allowed_minutes', { valueAsNumber: true })} bg="gray.50" />
                      </FormControl>
                      <Flex align="end" pb={2}>
                          <Checkbox {...register('shuffle')} size="lg" colorScheme="brand">Shuffle Question Order</Checkbox>
                      </Flex>
                  </SimpleGrid>
              </Box>

              <Divider />

              {/* 2. Content Scope */}
              <Box>
                  <Heading size="sm" textTransform="uppercase" color="gray.400" mb={4} letterSpacing="wide">2. Content Scope</Heading>
                  <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
                    <FormControl isInvalid={!!errors.class_id} isRequired>
                      <FormLabel fontWeight="600" color="gray.600">Class</FormLabel>
                      <Select placeholder="Select..." {...register('class_id', { required: true })} bg="gray.50">
                        {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </Select>
                    </FormControl>
                    <FormControl isInvalid={!!errors.subject_id} isRequired>
                      <FormLabel fontWeight="600" color="gray.600">Subject</FormLabel>
                      <Select placeholder="Select..." {...register('subject_id', { required: true })} disabled={!selectedClass} bg="gray.50">
                        {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </Select>
                    </FormControl>
                    <FormControl isInvalid={!!errors.chapter_ids} isRequired>
                      <FormLabel fontWeight="600" color="gray.600">Chapters</FormLabel>
                      <Select as="select" multiple {...register('chapter_ids', { required: 'Required' })} disabled={!selectedSubject} h="48px" bg="gray.50">
                        {chapters.map(c => <option key={c.id} value={c.id}>Ch. {c.chapter_number}: {c.name}</option>)}
                      </Select>
                    </FormControl>
                  </SimpleGrid>
              </Box>

              <Divider />

              {/* 3. Question Distribution */}
              <Box>
                  <Heading size="sm" textTransform="uppercase" color="gray.400" mb={4} letterSpacing="wide">3. Question Distribution</Heading>
                  <VStack spacing={5} align="stretch" bg="gray.50" p={6} borderRadius="xl">
                    <Box>
                       <Checkbox {...register('use_mcq')} fontWeight="bold" colorScheme="brand" size="lg" mb={2}>Multiple Choice (Section A)</Checkbox>
                        <Collapse in={useMCQ}>
                        <Stack direction={{ base: 'column', sm: 'row' }} spacing={4} pl={{ base: 0, md: 8 }}>
                            <FormControl isRequired={useMCQ}>
                                <FormLabel fontSize="sm">Count</FormLabel>
                                <Input size="sm" type="number" bg="white" {...register('mcq_count', { valueAsNumber: true, min: 1 })} />
                            </FormControl>
                            <FormControl isRequired={useMCQ}>
                                <FormLabel fontSize="sm">Marks Each</FormLabel>
                                <Input size="sm" type="number" bg="white" {...register('mcq_marks', { valueAsNumber: true, min: 1 })} />
                            </FormControl>
                        </Stack>
                        </Collapse>
                    </Box>
                    <Box>
                        <Checkbox {...register('use_short')} fontWeight="bold" colorScheme="brand" size="lg" mb={2}>Short Answers (Section B)</Checkbox>
                        <Collapse in={useShort}>
                        <Stack direction={{ base: 'column', sm: 'row' }} spacing={4} pl={{ base: 0, md: 8 }}>
                            <FormControl isRequired={useShort}>
                                <FormLabel fontSize="sm">Count</FormLabel>
                                <Input size="sm" type="number" bg="white" {...register('short_count', { valueAsNumber: true, min: 0 })} />
                            </FormControl>
                            <FormControl isRequired={useShort}>
                                <FormLabel fontSize="sm">Marks Each</FormLabel>
                                <Input size="sm" type="number" bg="white" {...register('short_marks', { valueAsNumber: true, min: 1 })} />
                            </FormControl>
                        </Stack>
                        </Collapse>
                    </Box>
                    <Box>
                        <Checkbox {...register('use_long')} fontWeight="bold" colorScheme="brand" size="lg" mb={2}>Long Answers (Section C)</Checkbox>
                        <Collapse in={useLong}>
                        <Stack direction={{ base: 'column', sm: 'row' }} spacing={4} pl={{ base: 0, md: 8 }}>
                            <FormControl isRequired={useLong}>
                                <FormLabel fontSize="sm">Count</FormLabel>
                                <Input size="sm" type="number" bg="white" {...register('long_count', { valueAsNumber: true, min: 0 })} />
                            </FormControl>
                            <FormControl isRequired={useLong}>
                                <FormLabel fontSize="sm">Marks Each</FormLabel>
                                <Input size="sm" type="number" bg="white" {...register('long_marks', { valueAsNumber: true, min: 1 })} />
                            </FormControl>
                        </Stack>
                        </Collapse>
                    </Box>
                  </VStack>
              </Box>

              <Stack direction={{ base: 'column', md: 'row' }} spacing={4} pt={4}>
                  <Button type="submit" colorScheme="brand" isLoading={isLoading} size="lg" width="full" shadow="md">
                    {isLoading ? 'Generating...' : 'Generate PDF Paper'}
                  </Button>
                  <Button colorScheme="teal" size="lg" width="full" variant="outline" onClick={(e) => { e.preventDefault(); handleGenerateLiveTest(methods.getValues); }} disabled={!selectedSubject || isLoading}>
                      <Icon as={FiExternalLink} mr={2} /> Launch Live Test
                  </Button>
              </Stack>

            </VStack>
          </CardBody>
        </Card>

        {error && (<Alert status="error" mt={6} borderRadius="lg"><AlertIcon /> {error}</Alert>)}

        {/* --- DOWNLOAD & QR CODE SECTION --- */}
        {generatedPaper && (
          <Stack direction={{ base: 'column', md: 'row' }} spacing={8} mt={8} align="start">
              <Box flex={1} w="100%">
                  <ExamPaperDisplay paper={generatedPaper} />
              </Box>
              
              {/* QR Code Card */}
              <Card p={6} borderRadius="xl" shadow="sm" bg="white" align="center" minW="300px">
                  <Heading size="md" mb={4} color="gray.700">Scan for Live Test</Heading>
                  <Box p={3} bg="white" borderRadius="lg" border="1px solid" borderColor="gray.200">
                      <QRCode value={liveTestLink} size={150} />
                  </Box>
                  <Text mt={4} fontSize="sm" color="gray.500" textAlign="center">
                      Students can scan this to start the {generatedPaper.title} immediately.
                  </Text>
              </Card>
          </Stack>
        )}
      </Container>
    </Box>
  );
};

export default Dashboard;