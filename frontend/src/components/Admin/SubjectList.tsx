import {
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
  Box,
  Heading,
  Text,
  Button,
  useDisclosure,
  Card,
  CardBody,
  CardHeader,
  Flex,
  Spacer,
} from '@chakra-ui/react';
import { AddIcon } from '@chakra-ui/icons';
import { Subject, ClassGrade } from '../../types';
import ChapterList from './ChapterList';
import SubjectModal from './SubjectModal';

interface SubjectListProps {
  selectedClass: ClassGrade | null; // --- ALLOWS NULL ---
  subjects: Subject[];
  onRefresh: () => void;
}

const SubjectList = ({ selectedClass, subjects, onRefresh }: SubjectListProps) => {
  const { isOpen, onOpen, onClose } = useDisclosure(); // For 'Add Subject' modal

  // --- THIS IS THE FIX ---
  // Don't render anything if no class is selected
  if (!selectedClass) {
    return null;
  }
  // --- END FIX ---

  return (
    <Card variant="outline" shadow="card-sm" borderRadius="xl">
      <CardHeader>
        <Flex align="center">
          <Heading size="md">Subjects for {selectedClass.name}</Heading>
          <Spacer />
          <Button
            leftIcon={<AddIcon />}
            size="sm"
            colorScheme="brand"
            onClick={onOpen}
          >
            Add Subject
          </Button>
        </Flex>
      </CardHeader>
      
      <CardBody p={0}>
        {subjects.length === 0 && (
          <Text color="gray.500" px={6} pb={6}>
            No subjects found for this class.
          </Text>
        )}
        <Accordion allowToggle>
          {subjects.map((subject) => (
            <AccordionItem key={subject.id} borderTopWidth="1px" _last={{ borderBottomWidth: "0px" }}>
              <h2>
                <AccordionButton py={4}>
                  <Box flex="1" textAlign="left" fontWeight="600" fontSize="lg">
                    {subject.name}
                  </Box>
                  <AccordionIcon />
                </AccordionButton>
              </h2>
              <AccordionPanel pb={4} bg="gray.50">
                <ChapterList subjectId={subject.id} onRefreshSubjects={onRefresh} />
              </AccordionPanel>
            </AccordionItem>
          ))}
        </Accordion>
      </CardBody>

      {/* --- Add Subject Modal --- */}
      <SubjectModal
        isOpen={isOpen}
        onClose={onClose}
        onSave={onRefresh}
        classId={selectedClass.id} // This is now safe
      />
    </Card>
  );
};

export default SubjectList;