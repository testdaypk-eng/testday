import {
  Box,
  Heading,
  Text,
  Button,
  HStack,
  VStack,
  Icon,
} from '@chakra-ui/react';
import { DownloadIcon } from '@chakra-ui/icons';

// This uses the GeneratedPaper interface from Dashboard.tsx
// In a real app, we'd move this to types.ts
interface GeneratedPaper {
  paper_id: number;
  title: string;
  subject_name: string;
  total_marks: number;
  time_allowed_minutes: number;
  student_pdf_url: string;
  teacher_pdf_url: string;
}

interface ExamPaperDisplayProps {
  paper: GeneratedPaper;
}

// A simple helper to get the full URL
const getDownloadUrl = (path: string) => {
  // Use window.location.origin to get the base URL (e.g., http://localhost:5173)
  // The /api proxy will handle the rest
  return `${window.location.origin}${path}`;
}

const ExamPaperDisplay = ({ paper }: ExamPaperDisplayProps) => {
  return (
    <Box mt={10} bg="white" p={8} borderRadius="lg" shadow="sm" borderWidth="1px">
      <VStack spacing={4}>
        <Icon as={DownloadIcon} w={10} h={10} color="green.500" />
        <Heading as="h2" size="lg">
          Paper Generated Successfully!
        </Heading>
        <Text fontSize="md" color="gray.600">
          {paper.title} - {paper.subject_name} ({paper.total_marks} Marks)
        </Text>
        <HStack spacing={6} pt={4}>
          <Button
            as="a"
            href={getDownloadUrl(paper.student_pdf_url)}
            target="_blank"
            colorScheme="brand"
            size="lg"
          >
            Download Student PDF
          </Button>
          <Button
            as="a"
            href={getDownloadUrl(paper.teacher_pdf_url)}
            target="_blank"
            colorScheme="teal"
            variant="outline"
            size="lg"
          >
            Download Teacher (Answer) PDF
          </Button>
        </HStack>
      </VStack>
    </Box>
  );
};

export default ExamPaperDisplay;