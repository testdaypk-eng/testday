import { useState, useEffect } from 'react';
import {
  Box, 
  Heading, 
  Button, 
  VStack, 
  Spinner, 
  Center, 
  Alert, 
  AlertIcon, 
  FormControl, 
  FormLabel, 
  Select, 
  Container, 
  Text, 
  Card, 
  CardBody, 
  Flex, 
  Icon, 
  HStack, 
  useColorMode,
  useColorModeValue,
  IconButton,
  Tooltip,
  List,
  ListItem,
  ListIcon,
  Badge,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { FiFileText, FiPlay, FiArrowLeft, FiSun, FiMoon, FiInfo, FiCheckCircle, FiRotateCcw, FiTrash2, FiClock } from 'react-icons/fi'; 
import api from '../services/api';
import { ClassGrade, Subject } from '../types';

interface TestHistoryItem {
    id: string;
    subject: string;
    date: string;
    score: number;
    total: number;
    wrong_ids: number[];
}

const TestSelection = () => {
  const navigate = useNavigate();
  
  // Theme Hooks
  const { colorMode, toggleColorMode } = useColorMode();
  const bgMain = useColorModeValue('gray.50', 'gray.900');
  const bgCard = useColorModeValue('white', 'gray.800');
  const textColor = useColorModeValue('gray.800', 'white');
  const textSub = useColorModeValue('gray.500', 'gray.400');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const inputBg = useColorModeValue('gray.50', 'gray.700');

  // State
  const [classes, setClasses] = useState<ClassGrade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [history, setHistory] = useState<TestHistoryItem[]>([]);
  
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  
  // --- NEW STATE: Question Count ---
  const [questionCount, setQuestionCount] = useState('15'); 
  // --------------------------------

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Data Fetching
  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const response = await api.get('/classes/');
        setClasses(response.data);
      } catch (err) {
        setError('Failed to load classes.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchClasses();
    
    const savedHistory = localStorage.getItem('student_test_history');
    if (savedHistory) {
        setHistory(JSON.parse(savedHistory));
    }
  }, []);

  useEffect(() => {
    const fetchSubjects = async () => {
      if (selectedClassId) {
        try {
          const response = await api.get(`/subjects/by_class/${selectedClassId}`);
          setSubjects(response.data);
        } catch (err) {
          setError('Failed to load subjects.');
        }
      } else {
        setSubjects([]);
      }
      setSelectedSubjectId('');
    };
    fetchSubjects();
  }, [selectedClassId]);

  const handleStartTest = async () => {
    if (!selectedClassId || !selectedSubjectId) {
      setError("Please select both a Class and a Subject.");
      return;
    }
    
    try {
        // --- SEND SELECTED COUNT ---
        const response = await api.post(`/exam/start-public-test?class_id=${selectedClassId}&subject_id=${selectedSubjectId}&num_questions=${questionCount}`);
        navigate(`/exam/${response.data.session_uuid}`, { replace: true });
    } catch (err: any) {
        const errorMsg = err.response?.data?.detail || 'Failed to start test.';
        setError(typeof errorMsg === 'object' ? JSON.stringify(errorMsg) : errorMsg);
    }
  };

  const handleViewReport = (uuid: string) => {
      navigate(`/exam/${uuid}`);
  }

  const clearHistory = () => {
      if(window.confirm("Clear all your test history?")) {
          localStorage.removeItem('student_test_history');
          setHistory([]);
      }
  }

  if (isLoading) {
    return <Center minH="100vh" bg={bgMain}><Spinner size="xl" color="brand.600" /></Center>;
  }

  return (
    <Box minH="100vh" bg={bgMain} transition="background 0.2s">
      
      {/* Header */}
      <Box bg={bgCard} boxShadow="sm" py={4} mb={10} borderBottom="1px solid" borderColor={borderColor}>
        <Container maxW="container.xl">
            <Flex justify="space-between" align="center">
                <HStack spacing={2}>
                    <Icon as={FiFileText} w={6} h={6} color="brand.600" />
                    <Heading size="md" color="brand.800" display={{ base: 'none', sm: 'block' }}>Testday</Heading>
                </HStack>
                
                <HStack spacing={3}>
                    <Tooltip label={colorMode === 'dark' ? "Light Mode" : "Dark Mode"}>
                        <IconButton 
                            aria-label="Toggle Theme" 
                            icon={colorMode === 'dark' ? <FiSun /> : <FiMoon />} 
                            onClick={toggleColorMode} 
                            variant="ghost" 
                            size="sm"
                        />
                    </Tooltip>
                    <Button variant="ghost" leftIcon={<FiArrowLeft />} onClick={() => navigate('/')} size="sm">
                        Home
                    </Button>
                </HStack>
            </Flex>
        </Container>
      </Box>

      <Container maxW="container.lg">
        <SimpleGrid columns={{ base: 1, md: history.length > 0 ? 2 : 1 }} spacing={8} alignItems="start">
            
            {/* LEFT COLUMN: NEW TEST */}
            <Card w="100%" borderRadius="2xl" shadow="xl" bg={bgCard} overflow="hidden" border="1px solid" borderColor={borderColor}>
                <Box bg="brand.600" h="6px" w="100%" />
                <CardBody p={8}>
                    <VStack spacing={6}>
                        <Box textAlign="center">
                            <Heading as="h1" size="xl" color="brand.600" mb={2}>
                            New Assessment
                            </Heading>
                            <Text color={textSub}>
                                Configure your test parameters below.
                            </Text>
                        </Box>

                        {error && (
                            <Alert status="error" borderRadius="md">
                                <AlertIcon />{error}
                            </Alert>
                        )}

                        <VStack spacing={5} w="100%">
                            <FormControl isRequired>
                                <FormLabel fontWeight="600" color={textColor}>Class / Grade</FormLabel>
                                <Select 
                                    placeholder="Select Class" 
                                    onChange={(e) => setSelectedClassId(e.target.value)}
                                    size="lg"
                                    bg={inputBg}
                                    borderRadius="md"
                                    border="1px solid"
                                    borderColor={borderColor}
                                >
                                {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </Select>
                            </FormControl>

                            <FormControl isRequired>
                                <FormLabel fontWeight="600" color={textColor}>Subject</FormLabel>
                                <Select 
                                    placeholder={selectedClassId ? "Select Subject" : "Select Class first"}
                                    onChange={(e) => setSelectedSubjectId(e.target.value)}
                                    disabled={!selectedClassId || subjects.length === 0}
                                    size="lg"
                                    bg={inputBg}
                                    borderRadius="md"
                                    border="1px solid"
                                    borderColor={borderColor}
                                >
                                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </Select>
                            </FormControl>

                            {/* --- NEW DROPDOWN: Number of Questions --- */}
                            <FormControl isRequired>
                                <FormLabel fontWeight="600" color={textColor}>Number of Questions</FormLabel>
                                <Select 
                                    value={questionCount} 
                                    onChange={(e) => setQuestionCount(e.target.value)}
                                    size="lg"
                                    bg={inputBg}
                                    borderRadius="md"
                                    border="1px solid"
                                    borderColor={borderColor}
                                >
                                    <option value="10">10 Questions (5 Mins)</option>
                                    <option value="15">15 Questions (8 Mins)</option>
                                    <option value="20">20 Questions (10 Mins)</option>
                                    <option value="30">30 Questions (15 Mins)</option>
                                    <option value="50">50 Questions (25 Mins)</option>
                                    <option value="100">Challenge Mode (100 Qs)</option>
                                </Select>
                            </FormControl>
                            {/* ------------------------------------------ */}

                            <Button
                                mt={4}
                                colorScheme="brand"
                                onClick={handleStartTest}
                                isDisabled={!selectedClassId || !selectedSubjectId}
                                w="100%"
                                size="lg"
                                height="3.5rem"
                                fontSize="1.1rem"
                                shadow="md"
                                rightIcon={<FiPlay />}
                                _hover={{ transform: 'translateY(-2px)', shadow: 'lg' }}
                                transition="all 0.2s"
                            >
                                Start Test
                            </Button>
                        </VStack>
                    </VStack>

                    <Box mt={10} pt={6} borderTop="1px dashed" borderColor={borderColor}>
                        <HStack mb={3}>
                            <Icon as={FiInfo} color="brand.500" />
                            <Text fontWeight="bold" fontSize="sm" color={textColor} textTransform="uppercase" letterSpacing="wide">
                                Test Info
                            </Text>
                        </HStack>
                        <List spacing={2} fontSize="sm" color={textSub}>
                            <ListItem><ListIcon as={FiClock} color="green.500" />Time: <strong>30 seconds</strong> per question.</ListItem>
                            <ListItem><ListIcon as={FiCheckCircle} color="green.500" />Use <strong>Fullscreen</strong> for focus.</ListItem>
                            <ListItem><ListIcon as={FiCheckCircle} color="green.500" />Progress is <strong>Auto-Saved</strong>.</ListItem>
                        </List>
                    </Box>
                </CardBody>
            </Card>

            {/* RIGHT COLUMN: HISTORY */}
            {history.length > 0 && (
                <VStack spacing={6} align="stretch">
                    <Flex justify="space-between" align="center">
                        <Heading size="md" color={textColor}>Recent Activity</Heading>
                        <Button size="xs" colorScheme="red" variant="ghost" leftIcon={<FiTrash2 />} onClick={clearHistory}>Clear</Button>
                    </Flex>
                    
                    {history.slice(0, 3).map((item, index) => (
                        <Card key={index} borderRadius="xl" shadow="md" bg={bgCard} border="1px solid" borderColor={borderColor}>
                            <CardBody p={4}>
                                <Flex justify="space-between" align="center" mb={2}>
                                    <Badge colorScheme="blue" borderRadius="full" px={2}>{item.subject}</Badge>
                                    <Text fontSize="xs" color={textSub}><Icon as={FiClock} mr={1} />{new Date(item.date).toLocaleDateString()}</Text>
                                </Flex>
                                <HStack justify="space-between" align="flex-end">
                                    <Stat>
                                        <StatLabel fontSize="xs" color={textSub}>Score</StatLabel>
                                        <StatNumber fontSize="xl" color={item.score/item.total >= 0.5 ? "green.500" : "red.500"}>
                                            {((item.score / item.total) * 100).toFixed(0)}%
                                        </StatNumber>
                                        <StatHelpText fontSize="xs" mb={0}>{item.score} / {item.total} Correct</StatHelpText>
                                    </Stat>
                                    <Button size="sm" variant="outline" rightIcon={<FiRotateCcw />} onClick={() => handleViewReport(item.id)}>
                                        Review
                                    </Button>
                                </HStack>
                            </CardBody>
                        </Card>
                    ))}
                </VStack>
            )}

        </SimpleGrid>
        
        <Text mt={12} textAlign="center" fontSize="xs" color="gray.500">
            Testday &copy; 2025. All rights reserved.
        </Text>

      </Container>
    </Box>
  );
};

export default TestSelection;