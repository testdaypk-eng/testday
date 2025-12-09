import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, 
  Heading, 
  Text, 
  Button, 
  VStack, 
  HStack, 
  Stack,
  Radio, 
  RadioGroup, 
  Spinner, 
  Center, 
  Alert, 
  AlertIcon, 
  Container, 
  Icon, 
  Card, 
  CardBody, 
  CardHeader, 
  Badge, 
  Divider, 
  Flex, 
  Spacer,
  Drawer,
  DrawerBody,
  DrawerHeader,
  DrawerOverlay,
  DrawerContent,
  DrawerCloseButton,
  DrawerFooter, 
  useDisclosure,
  SimpleGrid,
  useToast,
  Tooltip,
  IconButton,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  ModalFooter,
  useColorMode,
  useColorModeValue,
  Stat,
  StatLabel,
  StatNumber,
  StatGroup,
  Skeleton,
  SkeletonText,
  Input, 
  FormControl,
  FormLabel,
  Image
} from '@chakra-ui/react';
import { keyframes } from '@emotion/react'; 
import { 
  FiCheckCircle, FiXCircle, FiDownload, FiArrowRight, FiArrowLeft, 
  FiFileText, FiClock, FiCheck, FiGrid, FiAlertTriangle, 
  FiMaximize, FiMinimize, FiFlag, FiEdit3, FiTrash2, FiMoon, FiSun, FiVolume2, FiVolumeX, FiAward, FiUser
} from 'react-icons/fi';
import Confetti from 'react-confetti';
import html2canvas from 'html2canvas'; 
import api from '../services/api';
import { StudentQuestionOut, ExamSubmissionIn } from '../schemas/exam'; 

// --- SOUNDS (Oscillator Helper) ---
const playSound = (type: 'click' | 'success' | 'fail', isMuted: boolean) => {
    if (isMuted) return;
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.05);
    } else if (type === 'success') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(400, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(800, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
    } else if (type === 'fail') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(150, ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
    }
};

// --- TYPES ---
interface ExamData {
  session_uuid: string;
  title: string;
  time_allowed_minutes: number;
  status: string;
  questions: StudentQuestionOut[];
}
interface StudentAnswerState {
  question_id: number;
  mcq_answer_id: number | null;
}
interface ReportQuestion {
    question_id: number;
    text: string;
    marks: number;
    options: any[];
    student_answer_id: number | null;
    correct_option_id: number | null;
    is_correct: boolean | null;
}
interface FullSubmissionReport {
    score: number;
    total_marks: number;
    questions: ReportQuestion[];
    title: string;
}

// --- ANIMATION ---
const pulseRing = keyframes`
  0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(229, 62, 62, 0.7); }
  70% { transform: scale(1.05); box-shadow: 0 0 0 10px rgba(229, 62, 62, 0); }
  100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(229, 62, 62, 0); }
`;

const TestTaker = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  
  // Theme Hooks
  const { colorMode, toggleColorMode } = useColorMode();
  const bgMain = useColorModeValue('gray.50', 'gray.900');
  const bgCard = useColorModeValue('white', 'gray.800');
  const textColor = useColorModeValue('gray.800', 'white');
  const textSub = useColorModeValue('gray.600', 'gray.400');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const optionBg = useColorModeValue('white', 'gray.700');
  const optionBgSelected = useColorModeValue('brand.50', 'whiteAlpha.200');

  // UI Hooks
  const { isOpen: isDrawerOpen, onOpen: onDrawerOpen, onClose: onDrawerClose } = useDisclosure();
  const { isOpen: isScratchOpen, onOpen: onScratchOpen, onClose: onScratchClose } = useDisclosure();
  const { isOpen: isSubmitModalOpen, onOpen: onSubmitModalOpen, onClose: onSubmitModalClose } = useDisclosure();
  const { isOpen: isCertModalOpen, onOpen: onCertModalOpen, onClose: onCertModalClose } = useDisclosure(); // New: Cert Modal

  // State
  const [exam, setExam] = useState<ExamData | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<StudentAnswerState[]>([]);
  const [flaggedQuestions, setFlaggedQuestions] = useState<Set<number>>(new Set());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [report, setReport] = useState<FullSubmissionReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  // Certificate State
  const [studentName, setStudentName] = useState("");
  const [isCertLoading, setIsCertLoading] = useState(false);
  const certificateRef = useRef<HTMLDivElement>(null);

  // Scratchpad
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // --- 1. DATA FETCHING ---
  useEffect(() => {
    if (!sessionId) return;
    const fetchExam = async () => {
      try {
        const response = await api.get(`/exam/${sessionId}`);
        const examData: ExamData = response.data;
        
        if (examData.status === 'submitted' || examData.status === 'graded') {
            const reportRes = await api.get(`/exam/${sessionId}/report`);
            setReport(reportRes.data);
            setIsLoading(false);
            return;
        }
        setExam(examData);
        setTimeLeft(examData.time_allowed_minutes * 60);

        // Auto-Resume
        const savedAnswers = localStorage.getItem(`exam_progress_${sessionId}`);
        if (savedAnswers) {
            setAnswers(JSON.parse(savedAnswers));
            toast({
                title: "Progress Restored",
                description: "Welcome back! Your previous answers are loaded.",
                status: "info",
                duration: 3000,
                position: "top-right"
            });
        } else {
            const emptyAnswers = examData.questions.map((q: any) => ({
                question_id: q.id,
                mcq_answer_id: null,
            }));
            setAnswers(emptyAnswers);
        }
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to load exam.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchExam();
  }, [sessionId, toast]);

  // --- 2. AUTO-SAVE ---
  useEffect(() => {
      if (answers.length > 0 && sessionId && !report) {
          localStorage.setItem(`exam_progress_${sessionId}`, JSON.stringify(answers));
      }
  }, [answers, sessionId, report]);

  // --- 3. TIMER ---
  useEffect(() => {
    if (timeLeft === null || report) return; 
    if (timeLeft === 0) {
        handleFinalSubmit(true); 
        return;
    }
    const timerId = setInterval(() => {
        setTimeLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timerId);
  }, [timeLeft, report]);

  const formatTime = (seconds: number) => {
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  // --- 4. FOCUS MODE ---
  useEffect(() => {
      if (report) return; 
      const handleVisibilityChange = () => {
          if (document.hidden) {
              toast({
                  title: "⚠️ Focus Lost!",
                  description: "Switching tabs is strictly prohibited.",
                  status: "warning",
                  duration: 5000,
                  isClosable: true,
                  position: "top",
                  icon: <Icon as={FiAlertTriangle} w={6} h={6} />
              });
          }
      };
      document.addEventListener("visibilitychange", handleVisibilityChange);
      return () => {
          document.removeEventListener("visibilitychange", handleVisibilityChange);
      };
  }, [report, toast]);

  // --- 5. SCRATCHPAD ---
  const getCoordinates = (event: any) => {
      if (!canvasRef.current) return { x: 0, y: 0 };
      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      const clientX = event.touches ? event.touches[0].clientX : event.clientX;
      const clientY = event.touches ? event.touches[0].clientY : event.clientY;
      return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const startDrawing = (e: any) => {
      const { x, y } = getCoordinates(e.nativeEvent);
      if (contextRef.current) {
          contextRef.current.beginPath();
          contextRef.current.moveTo(x, y);
          setIsDrawing(true);
      }
  };

  const draw = (e: any) => {
      if (!isDrawing || !contextRef.current) return;
      const { x, y } = getCoordinates(e.nativeEvent);
      contextRef.current.lineTo(x, y);
      contextRef.current.stroke();
  };

  const finishDrawing = () => {
      if (contextRef.current) contextRef.current.closePath();
      setIsDrawing(false);
  };

  const clearCanvas = () => {
      if (canvasRef.current && contextRef.current) {
          contextRef.current.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
  }

  useEffect(() => {
      if (isScratchOpen) {
          setTimeout(() => {
              if (canvasRef.current && canvasRef.current.parentElement) {
                  const canvas = canvasRef.current;
                  canvas.width = canvas.parentElement.clientWidth;
                  canvas.height = 400; 
                  const context = canvas.getContext("2d");
                  if (context) {
                      context.lineCap = "round";
                      context.strokeStyle = colorMode === 'dark' ? "white" : "black"; 
                      context.lineWidth = 2;
                      contextRef.current = context;
                  }
              }
          }, 100);
      }
  }, [isScratchOpen, colorMode]);

  // --- HANDLERS ---
  const handleAnswerChange = useCallback((value: string) => {
    playSound('click', isMuted);
    setAnswers(prev => {
        const newAnswers = [...prev];
        newAnswers[currentQuestionIndex].mcq_answer_id = Number(value);
        return newAnswers;
    });
  }, [currentQuestionIndex, isMuted]);

  const goToNext = useCallback(() => {
    if (exam && currentQuestionIndex < exam.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  }, [exam, currentQuestionIndex]);

  const goToPrev = useCallback(() => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  }, [currentQuestionIndex]);

  const toggleFlag = useCallback(() => {
      setFlaggedQuestions(prev => {
          const newSet = new Set(prev);
          if (newSet.has(currentQuestionIndex)) newSet.delete(currentQuestionIndex);
          else newSet.add(currentQuestionIndex);
          return newSet;
      });
  }, [currentQuestionIndex]);

  useEffect(() => {
      if (report || isLoading || isScratchOpen || isSubmitModalOpen || isCertModalOpen) return;
      const handleKeyDown = (e: KeyboardEvent) => {
          if ((e.target as HTMLElement).tagName === 'TEXTAREA') return;
          if ((e.target as HTMLElement).tagName === 'INPUT') return; // Don't trigger when typing name
          switch(e.key) {
              case 'ArrowRight': goToNext(); break;
              case 'ArrowLeft': goToPrev(); break;
              case 'f': toggleFlag(); break;
              case '1': case '2': case '3': case '4': 
                  if (exam && exam.questions[currentQuestionIndex].question_type === 'mcq') {
                      const optIndex = parseInt(e.key) - 1;
                      const options = exam.questions[currentQuestionIndex].options;
                      if (options[optIndex]) handleAnswerChange(options[optIndex].id.toString());
                  }
                  break;
          }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToNext, goToPrev, toggleFlag, handleAnswerChange, exam, currentQuestionIndex, report, isLoading, isScratchOpen, isSubmitModalOpen, isCertModalOpen]);

  const toggleFullscreen = () => {
      if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen();
          setIsFullscreen(true);
      } else {
          if (document.exitFullscreen) {
              document.exitFullscreen();
              setIsFullscreen(false);
          }
      }
  };

  const jumpToQuestion = (index: number) => {
      setCurrentQuestionIndex(index);
      onDrawerClose(); 
  }

  const handlePreSubmit = () => {
      onSubmitModalOpen(); 
  };

  const handleFinalSubmit = async (autoSubmit = false) => {
    onSubmitModalClose();
    setIsSubmitting(true);
    try {
      const submissionPayload: ExamSubmissionIn = {
          answers: answers.filter(a => a.mcq_answer_id !== null).map(a => ({
              question_id: a.question_id,
              mcq_answer_id: a.mcq_answer_id,
              short_long_answer_text: null
          }))
      };
      const response = await api.post(`/exam/${sessionId}/submit`, submissionPayload);
      setReport(response.data);
      // ... existing code ...
// --- NEW: SAVE TO HISTORY ---
const newHistoryItem = {
    id: sessionId,
    subject: exam?.title || "Test",
    date: new Date().toISOString(),
    score: response.data.score,
    total: response.data.total_marks,
    wrong_ids: [] // Future use for revision mode
};

const existingHistory = JSON.parse(localStorage.getItem('student_test_history') || '[]');
// Add new item to start of array
const updatedHistory = [newHistoryItem, ...existingHistory];
localStorage.setItem('student_test_history', JSON.stringify(updatedHistory));
// ----------------------------
      
      localStorage.removeItem(`exam_progress_${sessionId}`);
      if (document.fullscreenElement) document.exitFullscreen(); 
      
      const score = response.data.score;
      const total = response.data.total_marks;
      if (score / total >= 0.5) playSound('success', isMuted);
      else playSound('fail', isMuted);

      if(autoSubmit) {
          toast({ title: "Time's Up!", description: "Exam submitted automatically.", status: "info", duration: 5000 });
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to submit exam.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadReport = () => {
      window.open(`${import.meta.env.VITE_API_URL || '/api'}/exam/${sessionId}/download-report`, '_blank');
  };

  // --- CERTIFICATE GENERATION ---
  const handleDownloadCertificate = async () => {
      if (!studentName.trim()) {
          toast({ title: "Name Required", description: "Please enter your name for the certificate.", status: "warning" });
          return;
      }
      setIsCertLoading(true);
      
      try {
          if (certificateRef.current) {
              const canvas = await html2canvas(certificateRef.current, {
                  scale: 2, 
                  backgroundColor: '#ffffff'
              });
              const image = canvas.toDataURL('image/png');
              const link = document.createElement('a');
              link.href = image;
              link.download = `TestDay-Certificate-${studentName.replace(/\s+/g, '_')}.png`;
              link.click();
              
              toast({ title: "Success", description: "Certificate downloaded!", status: "success" });
              onCertModalClose(); // Close modal after download
          }
      } catch (err) {
          console.error(err);
          toast({ title: "Error", description: "Failed to generate certificate.", status: "error" });
      } finally {
          setIsCertLoading(false);
      }
  };

  const cleanText = (textData: any) => {
      try {
          if (typeof textData === 'string') {
             if (textData.startsWith('{') || textData.startsWith('"')) {
                const parsed = JSON.parse(textData);
                if (parsed?.ops) return parsed.ops.map((o:any) => o.insert).join('');
             }
             return textData;
          }
          return JSON.stringify(textData);
      } catch { return textData; }
  };

  // --- SKELETON LOADING ---
  if (isLoading) {
    return (
      <Box minH="100vh" bg={bgMain} pb={10}>
        <Box bg={bgCard} boxShadow="sm" py={3} mb={6}>
            <Container maxW="container.xl">
                <Flex justify="space-between" align="center">
                    <Skeleton height="24px" width="150px" />
                    <Skeleton height="24px" width="80px" borderRadius="full" />
                </Flex>
            </Container>
        </Box>
        <Container maxW="3xl" px={{ base: 3, md: 6 }}>
            <Card borderRadius="2xl" shadow="xl" bg={bgCard}>
                <Box bg={borderColor} h="8px" w="100%">
                     <Skeleton height="100%" width="30%" startColor="brand.100" endColor="brand.300" />
                </Box>
                <CardHeader pb={0} pt={6}>
                     <VStack align="start" spacing={2}>
                        <Skeleton height="12px" width="100px" />
                        <Skeleton height="24px" width="60%" />
                     </VStack>
                     <Divider mt={6} />
                </CardHeader>
                <CardBody py={8} px={{ base: 4, md: 8 }}>
                    <VStack spacing={8} align="stretch">
                        <SkeletonText mt="4" noOfLines={3} spacing="4" skeletonHeight="4" />
                        <VStack align="stretch" spacing={3}>
                            {[1, 2, 3, 4].map((i) => (
                                <Skeleton key={i} height="60px" borderRadius="xl" />
                            ))}
                        </VStack>
                    </VStack>
                </CardBody>
            </Card>
        </Container>
      </Box>
    );
  }

  if (error) return <Center minH="100vh" bg={bgMain}><Alert status="error" maxW="md" borderRadius="lg"><AlertIcon /> {error}</Alert></Center>;

  // --- REPORT VIEW ---
  if (report) {
    const correctCount = report.questions.filter(q => q.is_correct).length;
    const totalQuestions = report.questions.length;
    const percentage = (correctCount / totalQuestions) * 100;
    const isPass = percentage >= 50;

    return (
        <Box minH="100vh" bg={bgMain} pb={10} overflowX="hidden" color={textColor}>
             {isPass && <Confetti width={window.innerWidth} height={window.innerHeight} recycle={false} numberOfPieces={500} />}

             <Box bg={bgCard} boxShadow="sm" py={4} mb={8}>
                <Container maxW="container.xl">
                    <Flex justify="space-between" align="center">
                        <HStack spacing={2}>
                            <Icon as={FiFileText} w={6} h={6} color="brand.600" />
                            <Heading size="md" color={textColor}>Testday</Heading>
                        </HStack>
                        <Button variant="ghost" size="sm" onClick={() => navigate('/')}>Back to Home</Button>
                    </Flex>
                </Container>
            </Box>

            <Container maxW="4xl" px={{ base: 4, md: 8 }}>
                <VStack spacing={6} align="stretch">
                    <Card bg={bgCard} borderRadius="xl" shadow="lg" borderTop="6px solid" borderColor={isPass ? "green.400" : "red.400"}>
                        <CardBody textAlign="center" py={8}>
                            <Heading size="md" color="gray.500" textTransform="uppercase" letterSpacing="wide" mb={2}>Test Results</Heading>
                            <Heading size="xl" mb={4} color={textColor}>{report.title}</Heading>
                            <HStack justify="center" spacing={12} my={6}>
                                <Box>
                                    <Heading size="3xl" color={isPass ? "green.500" : "red.500"}>{percentage.toFixed(0)}%</Heading>
                                    <Text fontWeight="bold" color="gray.500" mt={1}>Score</Text>
                                </Box>
                                <Divider orientation="vertical" height="60px" />
                                <Box>
                                    <Heading size="3xl" color={textColor}>{correctCount}<span style={{fontSize:'0.5em', color:'#aaa'}}>/{totalQuestions}</span></Heading>
                                    <Text fontWeight="bold" color="gray.500" mt={1}>Correct</Text>
                                </Box>
                            </HStack>
                            
                            <Stack direction={{ base: 'column', sm: 'row' }} justify="center" spacing={4} mt={8}>
                                <Button leftIcon={<FiDownload />} variant="outline" onClick={handleDownloadReport} shadow="sm" w={{ base: 'full', sm: 'auto' }}>Download PDF Report</Button>
                                <Button onClick={() => navigate('/test')} variant="solid" size="lg" colorScheme="gray" w={{ base: 'full', sm: 'auto' }}>Take Another Test</Button>
                            </Stack>

                            {/* --- GET CERTIFICATE BUTTON --- */}
                            {isPass && (
                                <Box mt={4}>
                                    <Button 
                                        variant="link" 
                                        colorScheme="brand" 
                                        leftIcon={<Icon as={FiAward} />}
                                        onClick={onCertModalOpen}
                                    >
                                        Get Certificate
                                    </Button>
                                </Box>
                            )}

                        </CardBody>
                    </Card>

                    <Heading size="md" mt={4} mb={2} color={textColor}>Detailed Analysis</Heading>
                    
                    {report.questions.map((q, index) => (
                        <Card key={q.question_id} bg={bgCard} borderRadius="lg" shadow="sm" borderLeft="4px solid" borderColor={q.is_correct ? "green.400" : "red.400"} overflow="hidden">
                            <CardBody>
                                <HStack align="start" mb={3} spacing={3}>
                                    <Badge colorScheme={q.is_correct ? "green" : "red"} fontSize="0.9em" px={2} borderRadius="md" flexShrink={0}>Q{index + 1}</Badge>
                                    <Text flex={1} fontWeight="600" fontSize={{ base: "md", md: "lg" }} color={textColor} dangerouslySetInnerHTML={{ __html: cleanText(q.text) }} />
                                    <Icon as={q.is_correct ? FiCheckCircle : FiXCircle} color={q.is_correct ? "green.500" : "red.500"} w={6} h={6} flexShrink={0} />
                                </HStack>

                                <VStack align="stretch" spacing={2} pl={{ base: 0, md: 2 }}>
                                    {q.options.map((opt, i) => {
                                        const isSelected = opt.id === q.student_answer_id;
                                        const isCorrect = opt.id === q.correct_option_id;
                                        let bg = "transparent";
                                        let borderColor = "transparent";
                                        let color = textSub;
                                        
                                        if (isCorrect) {
                                            bg = "green.50"; borderColor = "green.200"; color = "green.800";
                                        } else if (isSelected && !isCorrect) {
                                            bg = "red.50"; borderColor = "red.200"; color = "red.800";
                                        } else {
                                            borderColor = "gray.100";
                                        }

                                        return (
                                            <Box key={i} p={3} borderRadius="md" border="1px solid" borderColor={borderColor} bg={bg} color={color} fontWeight={isSelected || isCorrect ? "600" : "normal"}>
                                                <Flex align="start">
                                                    <Text fontWeight="bold" width="25px" flexShrink={0}>{['A','B','C','D'][i]}.</Text>
                                                    <Text flex={1}>{cleanText(opt.text)}</Text>
                                                    <Spacer display={{ base: 'none', md: 'block' }} />
                                                    <HStack display={{ base: 'none', md: 'flex' }}>
                                                        {isSelected && <Badge colorScheme={isCorrect ? "green" : "red"}>Your Answer</Badge>}
                                                        {isCorrect && !isSelected && <Badge colorScheme="green">Correct Answer</Badge>}
                                                    </HStack>
                                                </Flex>
                                                <Flex display={{ base: 'flex', md: 'none' }} mt={2} justify="flex-end">
                                                    {isSelected && <Badge colorScheme={isCorrect ? "green" : "red"}>Your Answer</Badge>}
                                                    {isCorrect && !isSelected && <Badge colorScheme="green">Correct Answer</Badge>}
                                                </Flex>
                                            </Box>
                                        )
                                    })}
                                </VStack>
                            </CardBody>
                        </Card>
                    ))}
                </VStack>
            </Container>

            {/* --- CERTIFICATE MODAL --- */}
            <Modal isOpen={isCertModalOpen} onClose={onCertModalClose} isCentered>
                <ModalOverlay backdropFilter="blur(5px)" />
                <ModalContent>
                    <ModalHeader>Claim Your Certificate</ModalHeader>
                    <ModalCloseButton />
                    <ModalBody>
                        <VStack spacing={4}>
                            <Icon as={FiAward} w={12} h={12} color="brand.500" />
                            <Text textAlign="center" color="gray.600">
                                Congratulations on passing! Enter your full name below to generate your official certificate.
                            </Text>
                            <FormControl isRequired>
                                <FormLabel>Student Name</FormLabel>
                                <Input 
                                    placeholder="e.g. Ali Khan" 
                                    value={studentName} 
                                    onChange={(e) => setStudentName(e.target.value)}
                                    size="lg"
                                />
                            </FormControl>
                        </VStack>
                    </ModalBody>
                    <ModalFooter>
                        <Button variant="ghost" mr={3} onClick={onCertModalClose}>Cancel</Button>
                        <Button colorScheme="brand" onClick={handleDownloadCertificate} isLoading={isCertLoading}>Download Now</Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            {/* --- HIDDEN CERTIFICATE TEMPLATE --- */}
            <div style={{ position: "absolute", left: "-9999px", top: 0 }}>
                <Box 
                    ref={certificateRef} 
                    w="800px" h="600px" bg="white" p={10} 
                    border="20px solid" borderColor="brand.600"
                    textAlign="center" color="black"
                    position="relative"
                >
                    <VStack spacing={4} h="100%" justify="center">
                        {/* BRANDING: TestDay */}
                        <Icon as={FiAward} w={20} h={20} color="brand.500" />
                        <Heading size="3xl" fontFamily="serif" color="brand.800">Certificate of Achievement</Heading>
                        <Text fontSize="xl" mt={4}>This is to certify that</Text>
                        <Heading size="2xl" borderBottom="2px solid" borderColor="gray.400" px={10} pb={2} mb={4} fontFamily="cursive">
                            {studentName || "Student Name"}
                        </Heading>
                        <Text fontSize="xl">has successfully completed the exam</Text>
                        <Heading size="lg" color="gray.700">{report.title}</Heading>
                        <Text fontSize="xl" mt={4}>with a score of</Text>
                        <Heading size="2xl" color={isPass ? "green.600" : "red.600"}>
                            {percentage.toFixed(1)}%
                        </Heading>
                        <HStack justify="space-between" w="100%" px={20} mt={10}>
                            <VStack>
                                <Text fontWeight="bold">{new Date().toLocaleDateString()}</Text>
                                <Box h="1px" w="150px" bg="black" />
                                <Text fontSize="sm">Date</Text>
                            </VStack>
                            <VStack>
                                <Text fontWeight="bold" fontFamily="cursive" fontSize="xl">TestDay</Text>
                                <Box h="1px" w="150px" bg="black" />
                                <Text fontSize="sm">Verified By</Text>
                            </VStack>
                        </HStack>
                    </VStack>
                </Box>
            </div>

        </Box>
    );
  }

  // --- LIVE TEST VIEW ---
  if (!exam) return null;

  const currentQuestion = exam.questions[currentQuestionIndex];
  const currentAnswer = answers[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / exam.questions.length) * 100;
  const isUrdu = exam.title.toLowerCase().includes('urdu');
  const totalQ = exam.questions.length;
  const answeredQ = answers.filter(a => a.mcq_answer_id !== null).length;
  const skippedQ = totalQ - answeredQ;
  const flaggedQ = flaggedQuestions.size;
  const isCriticalTime = timeLeft !== null && timeLeft < 300; 
  const isFlagged = flaggedQuestions.has(currentQuestionIndex);

  return (
    <Box minH="100vh" bg={bgMain} pb={10} transition="background 0.2s">
        <Box bg={bgCard} boxShadow="sm" py={3} mb={6} position="sticky" top="0" zIndex={10}>
            <Container maxW="container.xl">
                <Flex justify="space-between" align="center">
                    <HStack spacing={2}>
                        <Icon as={FiFileText} w={5} h={5} color="brand.600" />
                        <Heading size={{ base: "sm", md: "md" }} color={textColor} display={{ base: 'none', sm: 'block' }}>Testday</Heading>
                    </HStack>
                    
                    <HStack spacing={1}>
                        <Tooltip label="Scratchpad">
                            <IconButton aria-label="Scratchpad" icon={<FiEdit3 />} onClick={onScratchOpen} variant="ghost" size="sm" />
                        </Tooltip>
                        <Tooltip label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}>
                            <IconButton aria-label="Fullscreen" icon={isFullscreen ? <FiMinimize /> : <FiMaximize />} onClick={toggleFullscreen} variant="ghost" size="sm" />
                        </Tooltip>
                        <Tooltip label={colorMode === 'dark' ? "Light Mode" : "Dark Mode"}>
                            <IconButton aria-label="Theme" icon={colorMode === 'dark' ? <FiSun /> : <FiMoon />} onClick={toggleColorMode} variant="ghost" size="sm" />
                        </Tooltip>
                        <Tooltip label={isMuted ? "Unmute" : "Mute"}>
                            <IconButton aria-label="Mute" icon={isMuted ? <FiVolumeX /> : <FiVolume2 />} onClick={() => setIsMuted(!isMuted)} variant="ghost" size="sm" />
                        </Tooltip>

                        <Badge 
                            ml={2}
                            colorScheme={isCriticalTime ? "red" : "blue"} 
                            fontSize={{ base: "0.8em", md: "0.9em" }} 
                            px={3} py={1} 
                            borderRadius="full" 
                            display="flex" 
                            alignItems="center"
                            animation={isCriticalTime ? `${pulseRing} 2s infinite` : "none"}
                        >
                            <Icon as={FiClock} mr={1} /> 
                            {timeLeft !== null ? formatTime(timeLeft) : '...'}
                        </Badge>
                        
                        <Button size="sm" onClick={onDrawerOpen} leftIcon={<Icon as={FiGrid} />} colorScheme="gray" variant="outline" ml={2}>
                            {answeredQ}/{totalQ}
                        </Button>
                    </HStack>
                </Flex>
            </Container>
        </Box>

        <Container maxW="3xl" px={{ base: 3, md: 6 }}>
            <Card borderRadius="2xl" shadow="xl" overflow="hidden" bg={bgCard}>
                <Box bg={borderColor} h="8px" w="100%">
                     <Box bg="brand.500" h="100%" w={`${progress}%`} transition="width 0.4s ease-in-out" borderRadius="0 4px 4px 0" />
                </Box>
                
                <CardHeader pb={0} pt={6}>
                     <Flex justify="space-between" align="start">
                        <VStack align="start" spacing={1}>
                            <Text fontSize="xs" fontWeight="bold" letterSpacing="wide" color="gray.400" textTransform="uppercase">
                                Question {currentQuestionIndex + 1} of {exam.questions.length}
                            </Text>
                            <Heading size={{ base: "md", md: "lg" }} color={textColor} lineHeight="short">
                                {exam.title}
                            </Heading>
                        </VStack>
                        <Tooltip label="Mark for Review (F)">
                            <IconButton aria-label="Flag" icon={<FiFlag />} colorScheme={isFlagged ? "yellow" : "gray"} variant={isFlagged ? "solid" : "ghost"} onClick={toggleFlag} size="md" borderRadius="full" />
                        </Tooltip>
                     </Flex>
                     <Divider mt={6} borderColor={borderColor} />
                </CardHeader>

                <CardBody py={{ base: 6, md: 8 }} px={{ base: 4, md: 8 }}>
                    <VStack spacing={8} align="stretch">
                        <Text fontSize={{ base: "lg", md: "xl" }} fontWeight="600" lineHeight="tall" color={textColor} dir={isUrdu ? 'rtl' : 'ltr'} dangerouslySetInnerHTML={{ __html: cleanText(currentQuestion.text) }} />

                        <RadioGroup onChange={handleAnswerChange} value={currentAnswer.mcq_answer_id?.toString()}>
                            <VStack align="stretch" spacing={3} dir={isUrdu ? 'rtl' : 'ltr'}>
                                {currentQuestion.options.map((opt, idx) => {
                                    const isSelected = currentAnswer.mcq_answer_id === opt.id;
                                    return (
                                        <Box 
                                            key={opt.id} 
                                            as="label" 
                                            cursor="pointer"
                                            borderWidth="2px" 
                                            borderColor={isSelected ? "brand.500" : borderColor}
                                            bg={isSelected ? optionBgSelected : optionBg}
                                            p={{ base: 3, md: 4 }} 
                                            borderRadius="xl"
                                            transition="all 0.2s"
                                            _hover={{ borderColor: isSelected ? "brand.600" : "gray.400", shadow: "sm" }}
                                            shadow={isSelected ? "md" : "none"}
                                            position="relative"
                                        >
                                            <Radio value={opt.id.toString()} display="none" />
                                            <Text position="absolute" top={2} right={2} fontSize="xs" color="gray.400" display={{ base: 'none', md: 'block' }}>[{idx + 1}]</Text>
                                            <Flex align="start">
                                                <Center w="26px" h="26px" minW="26px" mt={1} mr={isUrdu ? 0 : 4} ml={isUrdu ? 4 : 0} borderRadius="full" border={isSelected ? "none" : "2px solid"} borderColor="gray.400" bg={isSelected ? "brand.500" : "transparent"} color="white" transition="all 0.2s" flexShrink={0}>
                                                    {isSelected && <Icon as={FiCheck} w={5} h={5} />}
                                                </Center>
                                                <Text fontSize={{ base: "md", md: "lg" }} fontWeight={isSelected ? "600" : "normal"} color={textColor} wordBreak="break-word">
                                                    {cleanText(opt.text)}
                                                </Text>
                                            </Flex>
                                        </Box>
                                    )
                                })}
                            </VStack>
                        </RadioGroup>
                    </VStack>
                </CardBody>
                
                <Box bg={useColorModeValue('gray.50', 'gray.700')} p={{ base: 4, md: 6 }} borderTopWidth="1px" borderColor={borderColor}>
                    <HStack justify="space-between" w="100%">
                        <Button onClick={goToPrev} disabled={currentQuestionIndex === 0} variant="ghost" size="lg" leftIcon={<FiArrowLeft />} color={textSub} flex={{ base: 1, md: 'initial' }}>Previous</Button>
                        {currentQuestionIndex === exam.questions.length - 1 ? (
                            <Button colorScheme="green" size="lg" onClick={handlePreSubmit} isLoading={isSubmitting} px={8} shadow="md" flex={{ base: 1, md: 'initial' }}>Finish Test</Button>
                        ) : (
                            <Button colorScheme="brand" size="lg" onClick={goToNext} rightIcon={<FiArrowRight />} px={8} shadow="md" flex={{ base: 1, md: 'initial' }}>Next</Button>
                        )}
                    </HStack>
                </Box>
            </Card>
        </Container>

        {/* --- QUESTION NAVIGATION DRAWER --- */}
        <Drawer isOpen={isDrawerOpen} placement="right" onClose={onDrawerClose} size="xs">
            <DrawerOverlay backdropFilter="blur(3px)" /> 
            <DrawerContent bg={bgCard}>
            <DrawerCloseButton />
            <DrawerHeader borderBottomWidth="1px" borderColor={borderColor}>Question Palette</DrawerHeader>
            <DrawerBody pt={6}>
                <SimpleGrid columns={4} spacing={3}>
                    {exam.questions.map((q, index) => {
                        const isAnswered = answers[index].mcq_answer_id !== null;
                        const isCurrent = currentQuestionIndex === index;
                        const isFlaggedQ = flaggedQuestions.has(index);
                        
                        let bg = useColorModeValue("white", "gray.700");
                        let color = textSub;
                        let bColor = borderColor;
                        
                        if (isCurrent) { bg = useColorModeValue("white", "gray.600"); color = "brand.500"; bColor = "brand.500"; } 
                        else if (isFlaggedQ) { bg = "yellow.100"; color = "yellow.800"; bColor = "yellow.400"; } 
                        else if (isAnswered) { bg = "green.100"; color = "green.700"; bColor = "green.200"; }

                        return (
                            <Button
                                key={q.id} bg={bg} color={color} border="2px solid" borderColor={bColor} onClick={() => jumpToQuestion(index)}
                                _hover={{ transform: 'scale(1.1)', shadow: 'md' }} size="md" borderRadius="lg"
                                shadow={isCurrent ? `0 0 0 3px var(--chakra-colors-brand-200)` : "sm"}
                                position="relative"
                            >
                                {index + 1}
                                {isFlaggedQ && !isCurrent && <Box position="absolute" top="-5px" right="-5px"><Icon as={FiFlag} color="orange.500" fill="orange.500" /></Box>}
                            </Button>
                        )
                    })}
                </SimpleGrid>
            </DrawerBody>
            <DrawerFooter borderTopWidth="1px" borderColor={borderColor}>
                <VStack w="100%" spacing={3} align="stretch">
                    <Text fontSize="sm" fontWeight="bold" color={textSub}>Summary</Text>
                    <HStack justify="space-between" fontSize="sm" color={textColor}><HStack><Box w={3} h={3} bg="green.200" borderRadius="sm" /> <Text>Answered</Text></HStack><Text fontWeight="bold">{answeredQ}</Text></HStack>
                    <HStack justify="space-between" fontSize="sm" color={textColor}><HStack><Box w={3} h={3} bg="yellow.100" borderRadius="sm" /> <Text>Flagged</Text></HStack><Text fontWeight="bold">{flaggedQ}</Text></HStack>
                    <HStack justify="space-between" fontSize="sm" color={textColor}><HStack><Box w={3} h={3} bg={borderColor} borderRadius="sm" /> <Text>Remaining</Text></HStack><Text fontWeight="bold">{totalQ - answeredQ}</Text></HStack>
                </VStack>
            </DrawerFooter>
            </DrawerContent>
        </Drawer>

        {/* --- SMART SUBMISSION MODAL --- */}
        <Modal isOpen={isSubmitModalOpen} onClose={onSubmitModalClose} isCentered motionPreset="slideInBottom">
            <ModalOverlay backdropFilter="blur(5px)" />
            <ModalContent bg={bgCard}>
                <ModalHeader>Ready to Submit?</ModalHeader>
                <ModalCloseButton />
                <ModalBody>
                    <VStack spacing={6} py={4}>
                        <StatGroup w="100%" textAlign="center">
                            <Stat>
                                <StatLabel color="gray.500">Attempted</StatLabel>
                                <StatNumber color="green.500">{answeredQ}</StatNumber>
                            </Stat>
                            <Stat>
                                <StatLabel color="gray.500">Flagged</StatLabel>
                                <StatNumber color="yellow.500">{flaggedQ}</StatNumber>
                            </Stat>
                            <Stat>
                                <StatLabel color="gray.500">Skipped</StatLabel>
                                <StatNumber color="red.500">{skippedQ}</StatNumber>
                            </Stat>
                        </StatGroup>
                        {skippedQ > 0 && (
                            <Alert status="warning" borderRadius="md">
                                <AlertIcon />
                                You have {skippedQ} unanswered questions. Are you sure?
                            </Alert>
                        )}
                    </VStack>
                </ModalBody>
                <ModalFooter>
                    <Button variant="ghost" mr={3} onClick={onSubmitModalClose}>Review</Button>
                    <Button colorScheme="brand" onClick={() => handleFinalSubmit(false)} isLoading={isSubmitting}>Confirm Submit</Button>
                </ModalFooter>
            </ModalContent>
        </Modal>

        {/* --- SCRATCHPAD MODAL --- */}
        <Modal isOpen={isScratchOpen} onClose={onScratchClose} size="xl" isCentered scrollBehavior="inside">
            <ModalOverlay backdropFilter="blur(5px)" />
            <ModalContent bg={bgCard}>
                <ModalHeader>Rough Work Area</ModalHeader>
                <ModalCloseButton />
                <ModalBody p={0} bg="white">
                    <Box border="1px solid" borderColor="gray.200" bg="white" cursor="crosshair" touchAction="none">
                        <canvas ref={canvasRef} onMouseDown={startDrawing} onMouseUp={finishDrawing} onMouseMove={draw} onMouseLeave={finishDrawing} onTouchStart={startDrawing} onTouchEnd={finishDrawing} onTouchMove={draw} style={{ display: 'block', width: '100%', height: '400px' }} />
                    </Box>
                </ModalBody>
                <ModalFooter bg={useColorModeValue('gray.50', 'gray.700')}>
                    <Button leftIcon={<FiTrash2 />} colorScheme="red" variant="ghost" mr={3} onClick={clearCanvas}>Clear</Button>
                    <Button onClick={onScratchClose}>Close</Button>
                </ModalFooter>
            </ModalContent>
        </Modal>

    </Box>
  );
};

export default TestTaker;