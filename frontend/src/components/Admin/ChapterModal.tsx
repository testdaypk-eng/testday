
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  Button,
  FormControl,
  FormLabel,
  Input,
  Textarea,
  FormErrorMessage,
  useToast,
} from '@chakra-ui/react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { useEffect } from 'react';
import api from '../../services/api';
import { Chapter } from '../../types';

interface ChapterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void; // Function to refresh the chapters list
  subjectId: number;
  existingChapter: Chapter | null;
}

type ChapterFormInputs = {
  name: string;
  description: string;
};

const ChapterModal = ({
  isOpen,
  onClose,
  onSave,
  subjectId,
  existingChapter,
}: ChapterModalProps) => {
  const {
    handleSubmit,
    register,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChapterFormInputs>();
  const toast = useToast();

  const isEditMode = !!existingChapter;

  // Pre-fill the form if we are editing
  useEffect(() => {
    if (isEditMode) {
      reset({
        name: existingChapter.name,
        description: existingChapter.description || '',
      });
    } else {
      reset({ name: '', description: '' });
    }
  }, [isOpen, isEditMode, existingChapter, reset]);

  const onSubmit: SubmitHandler<ChapterFormInputs> = async (data) => {
    const payload = { ...data, subject_id: subjectId };
    
    try {
      if (isEditMode) {
        // Update existing chapter
        await api.patch(`/chapters/${existingChapter.id}`, data);
      } else {
        // Create new chapter
        await api.post('/chapters/', payload);
      }
      
      toast({
        title: `Chapter ${isEditMode ? 'updated' : 'created'}.`,
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
      onSave(); // Refresh the parent list
      handleClose();

    } catch (err) {
      toast({
        title: 'Error',
        description: `Failed to ${isEditMode ? 'update' : 'create'} chapter.`,
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const handleClose = () => {
    reset(); // Clear the form
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose}>
      <ModalOverlay />
      <ModalContent as="form" onSubmit={handleSubmit(onSubmit)}>
        <ModalHeader>{isEditMode ? 'Edit Chapter' : 'Add New Chapter'}</ModalHeader>
        <ModalCloseButton />
        <ModalBody pb={6}>
          <FormControl isInvalid={!!errors.name} isRequired>
            <FormLabel htmlFor="name">Chapter Name</FormLabel>
            <Input
              id="name"
              placeholder="E.g., Chapter 1: The Saviour of Mankind"
              {...register('name', {
                required: 'Chapter name is required',
              })}
            />
            <FormErrorMessage>
              {errors.name && errors.name.message}
            </FormErrorMessage>
          </FormControl>

          <FormControl mt={4}>
            <FormLabel htmlFor="description">Description (Optional)</FormLabel>
            <Textarea
              id="description"
              placeholder="A brief summary of the chapter's contents."
              {...register('description')}
            />
          </FormControl>
        </ModalBody>

        <ModalFooter>
          <Button onClick={handleClose} mr={3}>
            Cancel
          </Button>
          <Button colorScheme="brand" isLoading={isSubmitting} type="submit">
            Save
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default ChapterModal;