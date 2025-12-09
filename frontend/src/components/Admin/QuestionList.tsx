import {
  Box,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Badge,
  IconButton,
  HStack,
  Text,
  Tag,
  TableContainer,
} from '@chakra-ui/react';
import { EditIcon, DeleteIcon } from '@chakra-ui/icons';
import { Question } from '../../types';

interface QuestionListProps {
  questions: Question[];
  onEdit: (question: Question) => void;
  onDelete: (questionId: number) => void;
}

const QuestionList = ({ questions, onEdit, onDelete }: QuestionListProps) => {
  // Helper to safely display rich text (JSON) as plain text
  const getPlainText = (textData: any) => {
    try {
      if (typeof textData === 'object' && textData?.ops) {
        return textData.ops[0]?.insert?.substring(0, 100) + '...';
      }
      // Handle plain text from our simplified modal
      if (typeof textData === 'string') {
         // Check if it's a JSON string
         if (textData.startsWith('{') && textData.endsWith('}')) {
            const data = JSON.parse(textData);
             if (data?.ops) {
                return data.ops[0]?.insert?.substring(0, 100) + '...';
             }
         }
         return textData.substring(0, 100) + '...'; // It's a plain string
      }
      return 'Invalid Question Text';
    } catch {
      return (textData || '').toString().substring(0, 100) + '...';
    }
  };

  const difficultyColor = {
    easy: 'green',
    medium: 'orange',
    hard: 'red',
  };

  if (questions.length === 0) {
    return (
      <Box textAlign="center" p={10} borderWidth="1px" borderRadius="xl" bg="white" shadow="card-sm">
        <Text fontSize="lg" color="gray.500">
          No questions found for the selected filter.
        </Text>
      </Box>
    );
  }

  return (
    <TableContainer bg="white" borderRadius="xl" shadow="card-sm" borderWidth="1px" borderColor="gray.200">
      <Table variant="simple">
        <Thead>
          <Tr>
            <Th w="50px">Q#</Th>
            <Th>Question Text</Th>
            <Th>Chapter</Th>
            <Th>Type</Th>
            <Th>Difficulty</Th>
            <Th>Marks</Th>
            <Th>Actions</Th>
          </Tr>
        </Thead>
        <Tbody>
          {questions.map((q) => (
            <Tr key={q.id} _hover={{ bg: 'gray.50' }}>
              <Td>
                <Tag colorScheme='gray' size="md">{q.question_number}</Tag>
              </Td>
              <Td>
                <Text title={getPlainText(q.text)} noOfLines={2} fontSize="sm">
                  {getPlainText(q.text)}
                </Text>
              </Td>
              <Td fontSize="sm">{q.chapter.name}</Td>
              <Td>
                <Tag size="sm" colorScheme="cyan">{q.question_type.toUpperCase()}</Tag>
              </Td>
              <Td>
                <Badge colorScheme={difficultyColor[q.difficulty]}>
                  {q.difficulty}
                </Badge>
              </Td>
              <Td>{q.marks}</Td>
              <Td>
                <HStack spacing={1}>
                  <IconButton
                    icon={<EditIcon />}
                    aria-label="Edit question"
                    size="sm"
                    variant="ghost"
                    onClick={() => onEdit(q)}
                  />
                  <IconButton
                    icon={<DeleteIcon />}
                    aria-label="Delete question"
                    size="sm"
                    colorScheme="red"
                    variant="ghost"
                    onClick={() => onDelete(q.id)}
                  />
                </HStack>
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    </TableContainer>
  );
};

export default QuestionList;