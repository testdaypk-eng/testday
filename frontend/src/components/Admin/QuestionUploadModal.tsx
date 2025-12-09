import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  Button,
  useToast,
  VStack,
  FormControl,
  FormLabel,
  Select,
  Box,
  Text,
  Icon,
  Center,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  List,
  ListItem,
  Input, // Added this import
  FormErrorMessage, // --- THIS IS THE FIX ---
} from '@chakra-ui/react';
import { useState, useEffect } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { FiUploadCloud } from 'react-icons/fi';
import api from '../../services/api';
import { Subject, Chapter } from '../../types';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadSuccess: () => void;
  subjects: Subject[];
  chapters: Chapter[];
  selectedSubjectId: string;
  selectedChapterId: string;
}

type UploadFormInputs = {
  chapter_id: string;
  file: FileList;
};

const QuestionUploadModal = ({
  isOpen,
  onClose,
  onUploadSuccess,
  subjects,
  chapters,
  selectedSubjectId,
  selectedChapterId,
}: UploadModalProps) => {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<UploadFormInputs>({
    defaultValues: {
      chapter_id: selectedChapterId || '',
    },
  });
  const toast = useToast();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadResult, setUploadResult] = useState<{ message: string; errors: string[] } | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  // Watch selected file
  const file = watch('file');
  useEffect(() => {
    if (file && file.length > 0) {
      setFileName(file[0].name);
    } else {
      setFileName(null);
    }
  }, [file]);

  const onSubmit: SubmitHandler<UploadFormInputs> = async (data) => {
    setUploadError(null);
    setUploadResult(null);

    const formData = new FormData();
    formData.append('chapter_id', data.chapter_id);
    formData.append('file', data.file[0]);

    try {
      const response = await api.post('/questions/upload-csv', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setUploadResult(response.data);
      onUploadSuccess(); // Refresh the main question list
    } catch (err: any) {
      setUploadError(err.response?.data?.detail || 'File upload failed.');
    }
  };

  const handleClose = () => {
    setUploadError(null);
    setUploadResult(null);
    setValue('file', undefined as any);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="xl">
      <ModalOverlay />
      <ModalContent as="form" onSubmit={handleSubmit(onSubmit)}>
        <ModalHeader>Upload Questions</ModalHeader>
        <ModalCloseButton />
        <ModalBody pb={6}>
          <VStack spacing={6}>
            {/* --- Success/Error Message Area --- */}
            {uploadResult ? (
              <Alert
                status="success"
                variant="subtle"
                flexDirection="column"
                alignItems="center"
                justifyContent="center"
                textAlign="center"
                borderRadius="md"
              >
                <AlertIcon boxSize="24px" mr={0} />
                <AlertTitle mt={4} mb={1} fontSize="lg">
                  Upload Complete!
                </AlertTitle>
                <AlertDescription maxWidth="sm">
                  {uploadResult.message}
                  {uploadResult.errors && uploadResult.errors.length > 0 && (
                    <Box mt={4} textAlign="left">
                      <Text fontWeight="bold">Errors:</Text>
                      <List spacing={2} fontSize="sm">
                        {uploadResult.errors.slice(0, 5).map((err, i) => (
                          <ListItem key={i}>- {err}</ListItem>
                        ))}
                        {uploadResult.errors.length > 5 && (
                          <Text>...and {uploadResult.errors.length - 5} more.</Text>
                        )}
                      </List>
                    </Box>
                  )}
                </AlertDescription>
              </Alert>
            ) : (
              <>
                <Text>
                  Upload a .csv or .xlsx file to add multiple questions to a chapter at once.
                </Text>
                <Button
                  as="a"
                  href="/question_template.csv" // Link to the file in /public
                  download
                  variant="outline"
                  colorScheme="brand"
                  size="sm"
                >
                  Download Template
                </Button>

                <FormControl isInvalid={!!errors.chapter_id} isRequired>
                  <FormLabel>Chapter to add questions to</FormLabel>
                  <Select
                    placeholder="Select a chapter"
                    {...register('chapter_id', { required: 'Please select a chapter' })}
                    defaultValue={selectedChapterId}
                    disabled={!subjects.length}
                  >
                    {chapters.map((c) => (
                      <option key={c.id} value={c.id}>
                        Ch. {c.chapter_number}: {c.name}
                      </option>
                    ))}
                  </Select>
                  <FormErrorMessage>{errors.chapter_id?.message}</FormErrorMessage>
                </FormControl>

                <FormControl isInvalid={!!errors.file} isRequired>
                  <FormLabel>Upload File</FormLabel>
                  <Center
                    p={10}
                    borderWidth={2}
                    borderColor={errors.file ? 'red.300' : 'gray.300'}
                    borderStyle="dashed"
                    borderRadius="md"
                    position="relative"
                  >
                    <VStack spacing={3}>
                      <Icon as={FiUploadCloud} w={10} h={10} color="gray.400" />
                      <Text fontWeight="medium" color="gray.500">
                        {fileName || 'Click to select file, or drag and drop'}
                      </Text>
                    </VStack>
                    <Input
                      type="file"
                      height="100%"
                      width="100%"
                      position="absolute"
                      top="0"
                      left="0"
                      opacity="0"
                      aria-hidden="true"
                      accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                      {...register('file', { required: 'A file is required' })}
                    />
                  </Center>
                  <FormErrorMessage>{errors.file?.message}</FormErrorMessage>
                </FormControl>
                
                {uploadError && (
                  <Alert status="error" borderRadius="md">
                    <AlertIcon /> {uploadError}
                  </Alert>
                )}
              </>
            )}
          </VStack>
        </ModalBody>

        <ModalFooter>
          <Button onClick={handleClose} mr={3} variant="ghost">
            {uploadResult ? 'Close' : 'Cancel'}
          </Button>
          {!uploadResult && (
            <Button colorScheme="brand" isLoading={isSubmitting} type="submit" shadow="sm">
              Upload
            </Button>
          )}
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default QuestionUploadModal;