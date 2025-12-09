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
  FormErrorMessage,
  useToast,
} from '@chakra-ui/react';
import { useForm, SubmitHandler } from 'react-hook-form';
import api from '../../services/api';

interface SubjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  classId: number;
}

type SubjectFormInputs = {
  name: string;
};

const SubjectModal = ({ isOpen, onClose, onSave, classId }: SubjectModalProps) => {
  const {
    handleSubmit,
    register,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SubjectFormInputs>();
  const toast = useToast();

  const onSubmit: SubmitHandler<SubjectFormInputs> = async (data) => {
    const payload = { ...data, class_id: classId };
    try {
      await api.post('/subjects/', payload);
      toast({
        title: 'Subject created.',
        description: `"${data.name}" has been added.`,
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
      onSave();
      handleClose();
    } catch (err) {
      toast({
        title: 'Error',
        description: 'Failed to create subject.',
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
    <Modal isOpen={isOpen} onClose={handleClose}>
      <ModalOverlay />
      <ModalContent as="form" onSubmit={handleSubmit(onSubmit)}>
        <ModalHeader>Add New Subject</ModalHeader>
        <ModalCloseButton />
        <ModalBody pb={6}>
          <FormControl isInvalid={!!errors.name} isRequired>
            <FormLabel htmlFor="name">Subject Name</FormLabel>
            <Input
              id="name"
              placeholder="E.g., English"
              {...register('name', {
                required: 'Subject name is required',
              })}
            />
            <FormErrorMessage>
              {errors.name && errors.name.message}
            </FormErrorMessage>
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

export default SubjectModal;