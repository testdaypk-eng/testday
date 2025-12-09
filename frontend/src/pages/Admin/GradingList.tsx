
import { useState, useEffect } from 'react';
import {
  Box,
  Heading,
  Spinner,
  Center,
  Alert,
  AlertIcon,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Badge,
  Button,
  TableContainer,
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { GradingDetailOut } from '../../schemas/exam'; // Use our new shared schema

const GradingList = () => {
  const [submissions, setSubmissions] = useState<GradingDetailOut[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchSubmissions = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.get('/grading/');
      setSubmissions(response.data);
    } catch (err) {
      setError('Failed to fetch submissions.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const getStatusColor = (status: string) => {
    if (status === 'graded') return 'green';
    if (status === 'submitted') return 'orange';
    return 'gray';
  };

  if (isLoading) {
    return <Center p={10}><Spinner size="xl" /></Center>;
  }

  return (
    <Box>
      <Heading as="h1" size="lg" mb={6}>
        Grade Submissions
      </Heading>

      {error && (
        <Alert status="error" mb={4}>
          <AlertIcon /> {error}
        </Alert>
      )}

      <TableContainer bg="white" borderRadius="lg" shadow="sm" borderWidth="1px">
        <Table variant="simple">
          <Thead>
            <Tr>
              <Th>Exam Title</Th>
              <Th>Student</Th>
              <Th>Status</Th>
              <Th>Score</Th>
              <Th>Submitted</Th>
              <Th>Actions</Th>
            </Tr>
          </Thead>
          <Tbody>
            {submissions.length === 0 && (
              <Tr>
                <Td colSpan={6} textAlign="center" p={10}>
                  No submissions found.
                </Td>
              </Tr>
            )}
            {submissions.map((sub) => (
              <Tr key={sub.id}>
                <Td>{sub.title}</Td>
                <Td>{sub.student.email}</Td>
                <Td>
                  <Badge colorScheme={getStatusColor(sub.status)}>
                    {sub.status}
                  </Badge>
                </Td>
                <Td fontWeight="bold">
                  {sub.score !== null ? `${sub.score} / ${sub.total_marks}` : 'N/A'}
                </Td>
                <Td>
                  {sub.submitted_at ? new Date(sub.submitted_at).toLocaleString() : 'N/A'}
                </Td>
                <Td>
                  <Button
                    colorScheme="brand"
                    size="sm"
                    onClick={() => navigate(`/admin/grading/${sub.id}`)}
                  >
                    {sub.status === 'graded' ? 'View' : 'Grade'}
                  </Button>
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default GradingList;