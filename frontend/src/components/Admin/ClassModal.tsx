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
import { ClassGrade } from '../../types';

interface ClassModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  existingClass: ClassGrade | null;
}

type ClassFormInputs = {
  name: string;
  description: string;
};

const ClassModal = ({ isOpen, onClose, onSave, existingClass }: ClassModalProps) => {
  const {
    handleSubmit,
    register,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ClassFormInputs>();
  const toast = useToast();

  const isEditMode = !!existingClass;

  useEffect(() => {
    if (isEditMode) {
      reset({
        name: existingClass.name,
        description: existingClass.description || '',
      });
    } else {
      reset({ name: '', description: '' });
    }
  }, [isOpen, isEditMode, existingClass, reset]);

  const onSubmit: SubmitHandler<ClassFormInputs> = async (data) => {
    try {
      if (isEditMode) {
        await api.patch(`/classes/${existingClass.id}`, data);
      } else {
        await api.post('/classes/', data);
      }
      
      toast({
        title: `Class ${isEditMode ? 'updated' : 'created'}.`,
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
      onSave();
      handleClose();
    } catch (err) {
      toast({
        title: 'Error',
        description: `Failed to ${isEditMode ? 'update' : 'create'} class.`,
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} isCentered>
      <ModalOverlay />
      <ModalContent as="form" onSubmit={handleSubmit(onSubmit)}>
        {/* --- THIS IS THE FIX --- */}
        <ModalHeader>{isEditMode ? 'Edit Class' : 'Add New Class'}</ModalHeader>
        <ModalCloseButton />
        <ModalBody pb={6}>
          <FormControl isInvalid={!!errors.name} isRequired>
            <FormLabel htmlFor="name">Class Name</FormLabel>
            <Input
              id="name"
              placeholder="E.g., Grade 9"
              {...register('name', { required: 'Class name is required' })}
            />
            <FormErrorMessage>
              {errors.name && errors.name.message}
            </FormErrorMessage>
          </FormControl>

          <FormControl mt={4}>
            <FormLabel htmlFor="description">Description (Optional)</FormLabel>
            <Textarea
              id="description"
              placeholder="A brief description of this class level."
              {...register('description')}
            />
          </FormControl>
        </ModalBody>
        {/* --- END FIX --- */}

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

export default ClassModal;