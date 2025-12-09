import { useState, useEffect } from 'react';
import {
  Box,
  Heading,
  VStack,
  Spinner,
  Center,
  Alert,
  AlertIcon,
  FormControl,
  FormLabel,
  Select,
  Grid,
  GridItem,
  Card,
  CardBody,
  Text,
  Container,
  Flex,
  HStack,
  Icon,
  Spacer,
  Button,
} from '@chakra-ui/react';
import api from '../../services/api';
import SubjectList from '../../components/Admin/SubjectList';
import { ClassGrade, Subject } from '../../types';
import { FiBookOpen, FiArrowLeft } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

const SubjectChapterManager = () => {
  const [classes, setClasses] = useState<ClassGrade[]>([]);
  const [selectedClass, setSelectedClass] = useState<ClassGrade | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(true);
  const [isLoadingSubjects, setIsLoadingSubjects] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  // Fetch all classes on mount
  const fetchClasses = async () => {
    setIsLoadingClasses(true);
    setError(null);
    try {
      const response = await api.get('/classes/');
      setClasses(response.data);
    } catch (err) {
      setError('Failed to fetch classes.');
    } finally {
      setIsLoadingClasses(false);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  // Fetch subjects when a class is selected
  const fetchSubjects = async (classId: string) => {
    setIsLoadingSubjects(true);
    setError(null);
    try {
      const response = await api.get(`/subjects/by_class/${classId}`);
      setSubjects(response.data);
    } catch (err) {
      setError('Failed to fetch subjects for this class.');
    } finally {
      setIsLoadingSubjects(false);
    }
  };

  const handleClassChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const classId = e.target.value;
    if (classId) {
      const foundClass = classes.find((c) => c.id === parseInt(classId, 10));
      setSelectedClass(foundClass || null);
      fetchSubjects(classId);
    } else {
      setSelectedClass(null);
      setSubjects([]);
    }
  };

  return (
    <Box minH="100vh" bg="brand.50" py={8} px={4}>
      <Container maxW="6xl">
        {/* --- Header --- */}
        <Flex align="center" mb={8} bg="white" p={4} borderRadius="xl" shadow="sm">
             <HStack spacing={3}>
                 <Box p={2} bg="brand.50" borderRadius="lg">
                    <Icon as={FiBookOpen} w={6} h={6} color="brand.600" />
                 </Box>
                 <Heading size="md" color="brand.800">Manage Subjects & Chapters</Heading>
             </HStack>
             <Spacer />
             <Button leftIcon={<Icon as={FiArrowLeft} />} variant="ghost" onClick={() => navigate('/admin')}>
                 Back
             </Button>
        </Flex>

        {error && (
          <Alert status="error" mb={4} borderRadius="lg" shadow="sm">
            <AlertIcon /> {error}
          </Alert>
        )}

        {/* --- Main Content Grid --- */}
        <Grid templateColumns={{ base: '1fr', lg: '300px 1fr' }} gap={8}>
          {/* --- Left Column: Class Selector --- */}
          <GridItem>
            <Card borderRadius="xl" shadow="lg" bg="white">
              <Box bg="gray.100" h="4px" w="100%" />
              <CardBody>
                <FormControl>
                  <FormLabel fontWeight="700" color="gray.600" textTransform="uppercase" fontSize="xs" letterSpacing="wide" mb={3}>
                    1. Select Grade Level
                  </FormLabel>
                  {isLoadingClasses ? (
                    <Center py={4}><Spinner color="brand.600" /></Center>
                  ) : (
                    <Select placeholder="Choose Class..." onChange={handleClassChange} size="lg" bg="gray.50" borderRadius="md">
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </Select>
                  )}
                </FormControl>
                <Text fontSize="sm" color="gray.400" mt={4}>
                    First select a class to view and manage its subjects and chapters.
                </Text>
              </CardBody>
            </Card>
          </GridItem>

          {/* --- Right Column: Subjects & Chapters --- */}
          <GridItem>
            {selectedClass ? (
              isLoadingSubjects ? (
                <Center p={20}> <Spinner size="xl" color="brand.600" /> </Center>
              ) : (
                <SubjectList
                  selectedClass={selectedClass}
                  subjects={subjects}
                  onRefresh={() => fetchSubjects(selectedClass.id.toString())}
                />
              )
            ) : (
              <Center h="300px" bg="white" borderRadius="2xl" shadow="md" border="2px dashed" borderColor="gray.200">
                <VStack>
                    <Icon as={FiBookOpen} w={12} h={12} color="gray.300" />
                    <Text color="gray.400" fontSize="lg">Please select a class from the left menu.</Text>
                </VStack>
              </Center>
            )}
          </GridItem>
        </Grid>
      </Container>
    </Box>
  );
};

export default SubjectChapterManager;