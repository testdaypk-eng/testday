import { useState, useEffect } from 'react';
import {
  Box,
  Heading,
  Button,
  VStack,
  HStack,
  Text,
  IconButton,
  Spinner,
  Center,
  Alert,
  AlertIcon,
  useDisclosure,
  Flex,
  Spacer,
  Card,
  CardHeader,
  CardBody,
  Divider,
  Icon,
  Container,
  Badge,
} from '@chakra-ui/react';
import { AddIcon, EditIcon, DeleteIcon } from '@chakra-ui/icons';
import { FiLayers, FiArrowLeft } from 'react-icons/fi'; // Added Icons
import api from '../../services/api';
import { ClassGrade } from '../../types';
import ClassModal from '../../components/Admin/ClassModal';
import { useNavigate } from 'react-router-dom'; // Added navigation

const ManageClasses = () => {
  const [classes, setClasses] = useState<ClassGrade[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [editingClass, setEditingClass] = useState<ClassGrade | null>(null);
  const navigate = useNavigate();

  const fetchClasses = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.get('/classes/');
      setClasses(response.data);
    } catch (err) {
      setError('Failed to fetch classes.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  const handleAddClick = () => {
    setEditingClass(null);
    onOpen();
  };

  const handleEditClick = (classGrade: ClassGrade) => {
    setEditingClass(classGrade);
    onOpen();
  };

  const handleDelete = async (classId: number) => {
    if (!window.confirm('Are you sure you want to delete this class? This will fail if it has subjects.')) {
      return;
    }
    try {
      await api.delete(`/classes/${classId}`);
      fetchClasses();
    } catch (err) {
      setError('Failed to delete class. Make sure no subjects are attached to it.');
    }
  };

  return (
    <Box minH="100vh" bg="brand.50" py={8} px={4}>
      <Container maxW="5xl">
        
        {/* --- Header --- */}
        <Flex align="center" mb={8} bg="white" p={4} borderRadius="xl" shadow="sm">
             <HStack spacing={3}>
                 <Box p={2} bg="brand.50" borderRadius="lg">
                    <Icon as={FiLayers} w={6} h={6} color="brand.600" />
                 </Box>
                 <Heading size="md" color="brand.800">Manage Classes</Heading>
             </HStack>
             <Spacer />
             <Button leftIcon={<Icon as={FiArrowLeft} />} variant="ghost" onClick={() => navigate('/admin')}>
                 Back
             </Button>
             <Button leftIcon={<AddIcon />} colorScheme="brand" onClick={handleAddClick} shadow="sm">
                Add New Class
             </Button>
        </Flex>

        {error && (
          <Alert status="error" mb={6} borderRadius="lg" shadow="sm">
            <AlertIcon /> {error}
          </Alert>
        )}

        {isLoading ? (
          <Center p={20}><Spinner size="xl" color="brand.600" /></Center>
        ) : (
          <Card borderRadius="2xl" shadow="xl" bg="white" overflow="hidden">
            <Box bg="brand.600" h="6px" w="100%" />
            <CardHeader pb={0}>
              <Heading size="md" color="gray.700">All Grade Levels</Heading>
              <Text color="gray.500" fontSize="sm">Manage the grade levels available in your system.</Text>
            </CardHeader>
            <CardBody>
              <VStack spacing={3} align="stretch">
                {classes.length === 0 && (
                  <Center p={10} bg="gray.50" borderRadius="xl" border="1px dashed" borderColor="gray.300">
                    <VStack>
                        <Icon as={FiLayers} w={10} h={10} color="gray.400" />
                        <Text color="gray.500">No classes found. Add one to get started.</Text>
                    </VStack>
                  </Center>
                )}
                {classes.map((classGrade, index) => (
                  <Box key={classGrade.id} bg="white" borderRadius="xl" border="1px solid" borderColor="gray.100" _hover={{ borderColor: "brand.200", shadow: "sm" }} transition="all 0.2s">
                    <HStack justify="space-between" p={5}>
                      <HStack spacing={4}>
                          <Badge colorScheme="blue" fontSize="0.9em" px={2} borderRadius="md">ID: {classGrade.id}</Badge>
                          <Box>
                            <Text fontWeight="bold" fontSize="lg" color="brand.900">{classGrade.name}</Text>
                            {classGrade.description && (
                                <Text fontSize="sm" color="gray.500">{classGrade.description}</Text>
                            )}
                          </Box>
                      </HStack>
                      <HStack>
                        <IconButton
                          icon={<EditIcon />}
                          aria-label="Edit class"
                          variant="ghost"
                          color="gray.500"
                          onClick={() => handleEditClick(classGrade)}
                        />
                        <IconButton
                          icon={<DeleteIcon />}
                          aria-label="Delete class"
                          variant="ghost"
                          colorScheme="red"
                          onClick={() => handleDelete(classGrade.id)}
                        />
                      </HStack>
                    </HStack>
                  </Box>
                ))}
              </VStack>
            </CardBody>
          </Card>
        )}

        <ClassModal
          isOpen={isOpen}
          onClose={onClose}
          onSave={fetchClasses}
          existingClass={editingClass}
        />
      </Container>
    </Box>
  );
};

export default ManageClasses;