import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  VStack,
  HStack,
  Text,
  IconButton,
  Spinner,
  Alert,
  AlertIcon,
  useDisclosure,
  Flex,
  Spacer,
  Tag, // --- NEW ---
} from '@chakra-ui/react';
import { AddIcon, EditIcon, DeleteIcon } from '@chakra-ui/icons';
import api from '../../services/api';
import { Chapter } from '../../types';
import ChapterModal from './ChapterModal';

interface ChapterListProps {
  subjectId: number;
  onRefreshSubjects: () => void;
}

const ChapterList = ({ subjectId }: ChapterListProps) => {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);

  const fetchChapters = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.get(`/chapters/by_subject/${subjectId}`);
      setChapters(response.data);
    } catch (err) {
      setError('Failed to fetch chapters.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchChapters();
  }, [subjectId]);

  const handleAddClick = () => {
    setEditingChapter(null);
    onOpen();
  };

  const handleEditClick = (chapter: Chapter) => {
    setEditingChapter(chapter);
    onOpen();
  };

  const handleDelete = async (chapterId: number) => {
    if (!window.confirm('Are you sure you want to delete this chapter?')) {
      return;
    }
    try {
      await api.delete(`/chapters/${chapterId}`);
      fetchChapters();
    } catch (err) {
      setError('Failed to delete chapter. It may have questions attached.');
    }
  };

  return (
    <Box>
      {error && (
        <Alert status="error" mb={4} size="sm">
          <AlertIcon /> {error}
        </Alert>
      )}
      {isLoading ? (
        <Spinner />
      ) : (
        <VStack align="stretch" spacing={3}>
          {chapters.length === 0 && (
            <Text color="gray.500" fontSize="sm">No chapters found for this subject.</Text>
          )}
          {chapters.map((chapter) => (
            <Flex
              key={chapter.id}
              justify="space-between"
              p={3}
              bg="white"
              borderRadius="md"
              shadow="card-sm"
              borderWidth="1px"
              borderColor="gray.100"
            >
              <HStack>
                {/* --- DISPLAY AUTO-NUMBER --- */}
                <Tag colorScheme="brand" size="md">
                  Ch. {chapter.chapter_number}
                </Tag>
                <Box>
                  <Text fontWeight="600">{chapter.name}</Text>
                  {chapter.description && (
                    <Text fontSize="sm" color="gray.600">
                      {chapter.description}
                    </Text>
                  )}
                </Box>
              </HStack>
              <HStack>
                <IconButton
                  icon={<EditIcon />}
                  aria-label="Edit chapter"
                  size="sm"
                  variant="ghost"
                  onClick={() => handleEditClick(chapter)}
                />
                <IconButton
                  icon={<DeleteIcon />}
                  aria-label="Delete chapter"
                  size="sm"
                  colorScheme="red"
                  variant="ghost"
                  onClick={() => handleDelete(chapter.id)}
                />
              </HStack>
            </Flex>
          ))}
        </VStack>
      )}
      <Button
        leftIcon={<AddIcon />}
        size="sm"
        variant="outline"
        mt={4}
        onClick={handleAddClick}
      >
        Add Chapter
      </Button>

      {/* --- Add/Edit Chapter Modal --- */}
      <ChapterModal
        isOpen={isOpen}
        onClose={onClose}
        subjectId={subjectId}
        onSave={fetchChapters}
        existingChapter={editingChapter}
      />
    </Box>
  );
};

export default ChapterList;